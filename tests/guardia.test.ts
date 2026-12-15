import {readRoom,roomKey,sendToRoom} from "@/lib/match-chat";
import {randomUUID} from "node:crypto";
import { activateRepresentative, onboard } from "@/lib/club-access";
import { gamePlayerTotals, savePlayerLines, sheetRoster, sheetTag } from "@/lib/player-lines";
import { recordMaps, latestSheets } from "@/lib/map-sheets";
/**
 * Pruebas de guardia y de trofeos contra PostgreSQL real.
 * Cada bloque parte de una base recién sembrada.
 */
import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { and, eq, isNull, sql } from "drizzle-orm";
import { freshDb } from "./helpers";
import type { DB } from "@/db";
import * as s from "@/db/schema";
import {
  registerClub, checkIn, freezeRosters, generateBracket, receiveCallback, setHold, startMatch,
  reportResult, confirmProposal, openDispute, resolveDispute, correctResult, publishStandings, DomainError,
  awardSeasonChampion,
} from "@/lib/competition";
import { dispatchOutbox } from "@/lib/notifications";
import { publishDueNews } from "@/lib/jobs";
import { can } from "@/lib/permissions";

let db: DB;
beforeAll(async () => { db = await freshDb(); });
afterAll(async () => { await db.$client.end(); });

const H = 3600_000, D = 24 * H;
const game = async (short: string) => (await db.select().from(s.games).where(eq(s.games.short, short)))[0];
const club = async (tag: string) => (await db.select().from(s.clubs).where(eq(s.clubs.tag, tag)))[0];
const code = async (fn: () => Promise<unknown>) => { try { await fn(); return "OK"; } catch (e) { return e instanceof DomainError ? e.code : String(e); } };

it("al abrir check-in avisa una sola vez a la capitanía inscrita de ese juego", async () => {
  const cup = await newTournament();
  const team = await club("ATA");
  const reg = await registerClub(db, {tournamentId:cup.id, clubId:team.id});
  const captains = await db.select().from(s.clubMembers).where(and(
    eq(s.clubMembers.clubId,team.id), eq(s.clubMembers.gameId,cup.gameId),
    eq(s.clubMembers.role,"captain"), isNull(s.clubMembers.leftAt)));
  expect(captains).toHaveLength(1);
  await freezeRosters(db,cup.id);
  expect(await code(() => freezeRosters(db,cup.id))).toBe("PHASE");
  const notes = await db.select().from(s.notifications).where(and(
    eq(s.notifications.kind,"checkin_open"), sql`${s.notifications.dedupeKey} like ${"%:"+reg.id}`));
  expect(notes.map(n=>n.playerId)).toEqual([captains[0].playerId]);
  expect(notes[0].body).toContain(cup.timezone);
});

async function newTournament(opts: { slots?: number; gameShort?: string; startsInDays?: number } = {}) {
  const g = await game(opts.gameShort ?? "VAL");
  const startsAt = new Date(Date.now() + (opts.startsInDays ?? 10) * D);
  const [t] = await db.insert(s.tournaments).values({
    gameId: g.id, slug: `test-${Math.random().toString(36).slice(2)}`, name: "Open de prueba", startsAt,
    registrationClosesAt: new Date(startsAt.getTime() - 3 * D), checkinClosesAt: new Date(startsAt.getTime() - 15 * 60_000),
    slots: opts.slots ?? 8, status: "registration", points: { "1": 100, "2": 70, "3": 45, "5": 20 },
  }).returning();
  return t;
}

async function playToFinal(t: typeof s.tournaments.$inferSelect, tags: string[]) {
  for (const tag of tags) await registerClub(db, { tournamentId: t.id, clubId: (await club(tag)).id });
  await freezeRosters(db, t.id);
  for (const r of await db.select().from(s.registrations).where(eq(s.registrations.tournamentId, t.id))) await checkIn(db, { registrationId: r.id, at: new Date(t.checkinClosesAt.getTime() - 1000) });
  await generateBracket(db, t.id, {at:new Date(t.checkinClosesAt.getTime()+1)});
  const rounds = Math.log2(tags.length);
  for (let round = 1; round < rounds; round++) {
    for (const m of await db.select().from(s.matches).where(and(eq(s.matches.tournamentId, t.id), eq(s.matches.round, round)))) {
      await correctResult(db, { matchId: m.id, scoreA: 2, scoreB: 0, actorId: 1, reason: "test" });
    }
  }
  const [final] = await db.select().from(s.matches).where(and(eq(s.matches.tournamentId, t.id), eq(s.matches.round, rounds)));
  return final;
}

describe("Inscripción y check-in", () => {
  it("rechaza un club sin admisión antes de reservar una plaza", async()=>{
    const [c]=await db.insert(s.clubs).values({name:"Pendiente",slug:"pendiente-test",tag:"PEN"}).returning();
    const t=await newTournament();
    expect(await code(()=>registerClub(db,{clubId:c.id,tournamentId:t.id}))).toBe("ADMISSION");
  });
  it("dos capitanes intentan ocupar la última plaza a la vez: solo entra uno", async () => {
    const t = await newTournament({ slots: 3 });
    await registerClub(db, { tournamentId: t.id, clubId: (await club("ATA")).id });
    await registerClub(db, { tournamentId: t.id, clubId: (await club("TER")).id });
    const [rom, cie] = [(await club("ROM")).id, (await club("CIE")).id];
    const results = await Promise.all([
      code(() => registerClub(db, { tournamentId: t.id, clubId: rom })),
      code(() => registerClub(db, { tournamentId: t.id, clubId: cie })),
    ]);
    expect(results.sort()).toEqual(["FULL", "OK"]);
    const [{ n }] = await db.select({ n: sql<number>`count(*)::int` }).from(s.registrations).where(eq(s.registrations.tournamentId, t.id));
    expect(n).toBe(3);
  });

  it("el mismo club no se inscribe dos veces", async () => {
    const t = await newTournament();
    const id = (await club("ATA")).id;
    await registerClub(db, { tournamentId: t.id, clubId: id });
    expect(await code(() => registerClub(db, { tournamentId: t.id, clubId: id }))).toBe("DUPLICATE");
  });

  it("un equipo que llega justo en el límite del check-in entra; un milisegundo después, no", async () => {
    const t = await newTournament();
    const a = await registerClub(db, { tournamentId: t.id, clubId: (await club("ATA")).id });
    const b = await registerClub(db, { tournamentId: t.id, clubId: (await club("TER")).id });
    await freezeRosters(db, t.id);
    expect(await code(() => checkIn(db, { registrationId: a.id, at: t.checkinClosesAt }))).toBe("OK");
    expect(await code(() => checkIn(db, { registrationId: b.id, at: new Date(t.checkinClosesAt.getTime() + 1) }))).toBe("LATE");
  });
});

describe("Resultados", () => {
  it("callback recibido dos veces y después uno antiguo: se aplica una sola vez", async () => {
    const t = await newTournament();
    for (const tag of ["ATA", "TER"]) await registerClub(db, { tournamentId: t.id, clubId: (await club(tag)).id });
    await freezeRosters(db, t.id);
    for (const r of await db.select().from(s.registrations).where(eq(s.registrations.tournamentId, t.id))) await checkIn(db, { registrationId: r.id, at: new Date(t.checkinClosesAt.getTime() - 1) });
    await generateBracket(db, t.id, {at:new Date(t.checkinClosesAt.getTime()+1)});
    const [m] = await db.select().from(s.matches).where(eq(s.matches.tournamentId, t.id));
    const sentAt = new Date();
    expect((await receiveCallback(db, { externalId: "prov-1", matchId: m.id, scoreA: 2, scoreB: 1, sentAt })).outcome).toBe("applied");
    expect((await receiveCallback(db, { externalId: "prov-1", matchId: m.id, scoreA: 2, scoreB: 1, sentAt })).outcome).toBe("duplicate");
    expect((await receiveCallback(db, { externalId: "prov-0", matchId: m.id, scoreA: 0, scoreB: 2, sentAt: new Date(sentAt.getTime() - 60_000) })).outcome).toBe("stale");
    const [after] = await db.select().from(s.matches).where(eq(s.matches.id, m.id));
    expect([after.scoreA, after.scoreB]).toEqual([2, 1]);
    const hist = await db.select().from(s.resultHistory).where(eq(s.resultHistory.matchId, m.id));
    expect(hist).toHaveLength(1);
  });

  it("2–1, reclamación del rival y resolución del árbitro: el cuadro avanza una sola vez", async () => {
    const t = await newTournament();
    const tags = ["ATA", "TER", "ROM", "CIE"];
    for (const tag of tags) await registerClub(db, { tournamentId: t.id, clubId: (await club(tag)).id });
    await freezeRosters(db, t.id);
    for (const r of await db.select().from(s.registrations).where(eq(s.registrations.tournamentId, t.id))) await checkIn(db, { registrationId: r.id, at: new Date(t.checkinClosesAt.getTime() - 1) });
    await generateBracket(db, t.id, {at:new Date(t.checkinClosesAt.getTime()+1)});
    const [sf] = await db.select().from(s.matches).where(and(eq(s.matches.tournamentId, t.id), eq(s.matches.round, 1), eq(s.matches.position, 0)));
    const clubA = (await db.select().from(s.registrations).where(eq(s.registrations.id, sf.regAId!)))[0].clubId;
    const clubB = (await db.select().from(s.registrations).where(eq(s.registrations.id, sf.regBId!)))[0].clubId;
    const r = await reportResult(db, { matchId: sf.id, clubId: clubA, scoreA: 2, scoreB: 1 });
    expect(r.changed).toBe(false);
    const d = await openDispute(db, { matchId: sf.id, clubId: clubB, reason: "Suplente no elegible" });
    expect(await code(() => confirmProposal(db, { proposalId: (r as { proposalId: number }).proposalId, clubId: clubB }))).toBe("REVIEW");
    await resolveDispute(db, { disputeId: d.id, scoreA: 1, scoreB: 2, actorId: 1, resolution: "Suplente no elegible: se da el partido al rival" });
    const linked = await db.select().from(s.tickets).where(eq(s.tickets.disputeId, d.id));
    expect(linked).toHaveLength(1);
    expect(linked[0]).toMatchObject({status:"closed",clubId:clubB,matchId:sf.id,assigned:1});
    const posts=await db.select().from(s.ticketPosts).where(eq(s.ticketPosts.ticketId,linked[0].id)).orderBy(s.ticketPosts.id);
    expect(posts.map(p=>p.writer)).toEqual(["club","organización"]);
    const receipt={account:1,post:posts[0].id};
    await db.insert(s.ticketReceipts).values(receipt);
    expect(await db.insert(s.ticketReceipts).values(receipt).onConflictDoNothing().returning()).toHaveLength(0);
    expect(await code(() => resolveDispute(db, { disputeId: d.id, scoreA: 1, scoreB: 2, actorId: 1, resolution: "repetida" }))).toBe("NOT_OPEN");
    const [final] = await db.select().from(s.matches).where(and(eq(s.matches.tournamentId, t.id), eq(s.matches.round, 2)));
    expect(final.regAId).toBe(sf.regBId);
    const [{ n }] = await db.select({ n: sql<number>`count(*)::int` }).from(s.matches)
      .where(and(eq(s.matches.tournamentId, t.id), sql`(${s.matches.regAId} = ${sf.regBId} or ${s.matches.regBId} = ${sf.regBId})`, eq(s.matches.round, 2)));
    expect(n).toBe(1);
  });

  it("una corrección que cambia el ganador con el cruce siguiente empezado se bloquea", async () => {
    const t = await newTournament();
    for (const tag of ["ATA", "TER", "ROM", "CIE"]) await registerClub(db, { tournamentId: t.id, clubId: (await club(tag)).id });
    await freezeRosters(db, t.id);
    for (const r of await db.select().from(s.registrations).where(eq(s.registrations.tournamentId, t.id))) await checkIn(db, { registrationId: r.id, at: new Date(t.checkinClosesAt.getTime() - 1) });
    await generateBracket(db, t.id, {at:new Date(t.checkinClosesAt.getTime()+1)});
    const sfs = await db.select().from(s.matches).where(and(eq(s.matches.tournamentId, t.id), eq(s.matches.round, 1)));
    for (const m of sfs) await correctResult(db, { matchId: m.id, scoreA: 2, scoreB: 0, actorId: 1, reason: "acta" });
    const [final] = await db.select().from(s.matches).where(and(eq(s.matches.tournamentId, t.id), eq(s.matches.round, 2)));
    await startMatch(db, final.id);
    expect(await code(() => correctResult(db, { matchId: sfs[0].id, scoreA: 0, scoreB: 2, actorId: 1, reason: "corrección" }))).toBe("PROPAGATION_BLOCKED");
    // Corregir el marcador sin cambiar el ganador sí se permite
    expect(await code(() => correctResult(db, { matchId: sfs[0].id, scoreA: 2, scoreB: 1, actorId: 1, reason: "marcador" }))).toBe("OK");
  });

  it("ratificar una semifinal reclamada conserva los rivales y el estado de la final en juego", async () => {
    const t = await newTournament();
    const final = await playToFinal(t, ["ATA","TER","ROM","CIE"]);
    await startMatch(db, final.id);
    const [semi] = await db.select().from(s.matches).where(eq(s.matches.nextMatchId, final.id));
    const [r] = await db.select().from(s.registrations).where(eq(s.registrations.id,semi.regAId!));
    const dispute=await openDispute(db,{matchId:semi.id,clubId:r.clubId,reason:"Comprobar el acta oficial"});
    const resolution={disputeId:dispute.id,actorId:1,resolution:"Acta examinada en revisión"};
    expect(await code(()=>resolveDispute(db,{...resolution,scoreA:0,scoreB:2}))).toBe("PROPAGATION_BLOCKED");
    await resolveDispute(db,{...resolution,scoreA:2,scoreB:0});
    const [after]=await db.select().from(s.matches).where(eq(s.matches.id,final.id));
    expect([after.status,after.regAId,after.regBId]).toEqual(["live",final.regAId,final.regBId]);
  });

  it("un marcador imposible para la serie se rechaza", async () => {
    const [m] = await db.select().from(s.matches).where(eq(s.matches.status, "scheduled")).limit(1);
    expect(await code(() => correctResult(db, { matchId: m.id, scoreA: 3, scoreB: 0, actorId: 1, reason: "x" }))).toBe("SCORE");
  });
});

describe("Emisión y worker", () => {
  it("realización retiene un encuentro mientras el worker procesa su inicio: nunca queda en juego y retenido", async () => {
    for (let i = 0; i < 5; i++) {
      const t = await newTournament();
      for (const tag of ["ATA", "TER"]) await registerClub(db, { tournamentId: t.id, clubId: (await club(tag)).id });
      await freezeRosters(db, t.id);
      for (const r of await db.select().from(s.registrations).where(eq(s.registrations.tournamentId, t.id))) await checkIn(db, { registrationId: r.id, at: new Date(t.checkinClosesAt.getTime() - 1) });
      await generateBracket(db, t.id, {at:new Date(t.checkinClosesAt.getTime()+1)});
      const [m] = await db.select().from(s.matches).where(eq(s.matches.tournamentId, t.id));
      await Promise.all([code(() => setHold(db, m.id, true)), startMatch(db, m.id)]);
      const [after] = await db.select().from(s.matches).where(eq(s.matches.id, m.id));
      expect(after.status === "live" && after.heldForBroadcast).toBe(false);
    }
  });

  it("si el worker se reinicia con un aviso pendiente, el jugador lo recibe una sola vez", async () => {
    const [p] = await db.select().from(s.players).where(eq(s.players.nick, "vega"));
    // Drenar los eventos de los encuentros anteriores para interrumpir justo este aviso.
    while (await dispatchOutbox(db)) { /* vaciar */ }
    const [ev] = await db.insert(s.outbox).values({ kind: "trophy_awarded", payload: { trophyId: 1, playerId: p.id }, dedupeKey: "test:restart" }).returning();
    await expect(dispatchOutbox(db, { crashAfterDeliver: true })).rejects.toThrow("SIMULATED_CRASH");
    const [pending] = await db.select().from(s.outbox).where(eq(s.outbox.id, ev.id));
    expect(pending.sentAt).toBeNull();
    expect(pending.leaseToken).toBeTruthy();
    await db.update(s.outbox).set({ availableAt: new Date(0) }).where(eq(s.outbox.id, ev.id));
    await dispatchOutbox(db);
    const n = await db.select().from(s.notifications).where(eq(s.notifications.dedupeKey, "test:restart"));
    expect(n).toHaveLength(1);
    const [done] = await db.select().from(s.outbox).where(eq(s.outbox.id, ev.id));
    expect(done.sentAt).not.toBeNull();
  });

  it("una noticia programada se publica cuando llega su hora", async () => {
    const [n] = await db.select().from(s.news).where(eq(s.news.status, "scheduled"));
    expect(await publishDueNews(db, new Date())).toBe(0);
    expect(await publishDueNews(db, new Date(n.publishAt!.getTime() + 1000))).toBe(1);
  });
});

describe("Trofeos", () => {
  it("al ser oficial la final, cada jugador de las plantillas congeladas recibe su trofeo una vez", async () => {
    const t = await newTournament();
    const final = await playToFinal(t, ["ATA", "TER", "ROM", "CIE"]);
    await correctResult(db, { matchId: final.id, scoreA: 2, scoreB: 1, actorId: 1, reason: "acta final" });
    await correctResult(db, { matchId: final.id, scoreA: 2, scoreB: 1, actorId: 1, reason: "reenvío" }); // idempotente
    const rows = await db.select({ tr: s.trophies, tt: s.trophyTypes }).from(s.trophies).innerJoin(s.trophyTypes, eq(s.trophyTypes.id, s.trophies.trophyTypeId))
      .where(and(eq(s.trophies.tournamentId, t.id), isNull(s.trophies.revokedAt)));
    const champs = rows.filter((r) => r.tt.code === "open_champion");
    const finalists = rows.filter((r) => r.tt.code === "open_finalist");
    const winnerRoster = await db.select().from(s.registrationRoster).where(eq(s.registrationRoster.registrationId, final.regAId!));
    expect(champs).toHaveLength(winnerRoster.length);
    expect(finalists.length).toBeGreaterThanOrEqual(5);
    expect(new Set(champs.map((c) => c.tr.playerId)).size).toBe(champs.length);
    const [tt] = await db.select().from(s.tournaments).where(eq(s.tournaments.id, t.id));
    expect(tt.status).toBe("finished");
  });

  it("si se corrige el resultado de la final, los trofeos se revocan y se conceden a los correctos sin duplicados", async () => {
    const t = await newTournament();
    const final = await playToFinal(t, ["ATA", "TER", "ROM", "CIE"]);
    await correctResult(db, { matchId: final.id, scoreA: 2, scoreB: 0, actorId: 1, reason: "acta" });
    const [loser]=await db.select().from(s.registrations).where(eq(s.registrations.id,final.regBId!));
    const review=await openDispute(db,{matchId:final.id,clubId:loser.clubId,reason:"Revisión del acta de la final"});
    await resolveDispute(db,{disputeId:review.id,scoreA:1,scoreB:2,actorId:1,resolution:"Resultado de la final corregido"});
    const active = await db.select({ tr: s.trophies, tt: s.trophyTypes }).from(s.trophies).innerJoin(s.trophyTypes, eq(s.trophyTypes.id, s.trophies.trophyTypeId))
      .where(and(eq(s.trophies.tournamentId, t.id), isNull(s.trophies.revokedAt)));
    const regB = (await db.select().from(s.registrations).where(eq(s.registrations.id, final.regBId!)))[0];
    expect(active.filter((r) => r.tt.code === "open_champion").every((r) => r.tr.clubId === regB.clubId)).toBe(true);
    const revoked = await db.select().from(s.trophies).where(and(eq(s.trophies.tournamentId, t.id), sql`${s.trophies.revokedAt} is not null`));
    expect(revoked.length).toBeGreaterThan(0);
    // Ningún jugador tiene dos trofeos activos del mismo tipo en el mismo torneo
    const [{ dup }] = await db.select({ dup: sql<number>`count(*)::int` }).from(sql`(select player_id, trophy_type_id from trophies where tournament_id = ${t.id} and revoked_at is null group by 1,2 having count(*) > 1) x`);
    expect(dup).toBe(0);
    const evs = await db.select().from(s.outbox).where(sql`${s.outbox.kind} = 'trophy_revoked'`);
    expect(evs.length).toBe(revoked.length);
  });

  it("un jugador que cambia de club conserva sus trofeos con el club con el que los ganó", async () => {
    const rows = await db.select({ t: s.tournaments.name, c: s.clubs.tag }).from(s.trophies)
      .innerJoin(s.players, eq(s.players.id, s.trophies.playerId)).innerJoin(s.clubs, eq(s.clubs.id, s.trophies.clubId))
      .innerJoin(s.tournaments, eq(s.tournaments.id, s.trophies.tournamentId))
      .where(and(eq(s.players.nick, "noa7"), isNull(s.trophies.revokedAt)));
    expect(rows).toContainEqual({ t: "Copa de Verano 2026", c: "FAR" });
    expect(rows).toContainEqual({ t: "Open 1 · Otoño", c: "ATA" });
  });

  it("deniega la capitanía de otro juego en el mismo club", async()=>{
    const {captainForGame}=await import("@/lib/pilot");
    const [m]=await db.select().from(s.clubMembers).where(eq(s.clubMembers.role,"captain"));
    const [other]=await db.select().from(s.games).where(sql`${s.games.id} <> ${m.gameId}`);
    expect(await captainForGame(m.playerId,m.clubId,m.gameId)).toBeDefined();
    expect(await captainForGame(m.playerId,m.clubId,other.id)).toBeUndefined();
  });
  it("rechaza check-in antes de abrirlo y tras una retirada",async()=>{
    const t=await newTournament();
    const r=await registerClub(db,{tournamentId:t.id,clubId:(await club("ATA")).id});
    expect(await code(()=>checkIn(db,{registrationId:r.id}))).toBe("PHASE");
    await freezeRosters(db,t.id);
    await db.update(s.registrations).set({status:"withdrawn"}).where(eq(s.registrations.id,r.id));
    expect(await code(()=>checkIn(db,{registrationId:r.id}))).toBe("PHASE");
  });
  it("un empate real en la clasificación final impide conceder el título",async()=>{
    const g=await game("VAL");
    const [season]=await db.insert(s.seasons).values({name:"Empate",gameId:g.id,year:2026,closedAt:new Date()}).returning();
    const pair=await Promise.all(["ATA","TER"].map(club));
    await db.insert(s.standingsVersions).values({seasonId:season.id,version:1,data:pair.map(c=>({clubId:c.id,clubName:c.name,tag:c.tag,total:100,position:1,shared:true,breakdown:[]}))});
    expect(await code(()=>awardSeasonChampion(db,season.id))).toBe("TIE");
    expect(await db.select().from(s.trophies).where(eq(s.trophies.seasonId,season.id))).toHaveLength(0);
  });
  it("una temporada abierta no concede el título", async () => {
    const [season] = await db.select().from(s.seasons).innerJoin(s.games, eq(s.games.id, s.seasons.gameId)).where(eq(s.games.short, "CS2"));
    const r = await code(() => awardSeasonChampion(db, season.seasons.id));
    expect(r).toBe("SEASON_OPEN");
  });
});

describe("Clasificación publicada", () => {
  it("el ranking público sigue mostrando la última versión oficial hasta la siguiente publicación", async () => {
    const [{ seasons: season }] = await db.select().from(s.seasons).innerJoin(s.games, eq(s.games.id, s.seasons.gameId)).where(eq(s.games.short, "LOL"));
    const latest = async () => (await db.select().from(s.standingsVersions).where(eq(s.standingsVersions.seasonId, season.id)).orderBy(sql`version desc`).limit(1))[0];
    const before = await latest();
    // Terminar el Open 2 de LoL cambia el cálculo pero no lo publicado
    const [t] = await db.select().from(s.tournaments).where(eq(s.tournaments.slug, "lol-open-2"));
    const [d] = await db.select().from(s.disputes).innerJoin(s.matches, eq(s.matches.id, s.disputes.matchId)).where(and(eq(s.matches.tournamentId, t.id), eq(s.disputes.status, "open")));
    await resolveDispute(db, { disputeId: d.disputes.id, scoreA: 2, scoreB: 1, actorId: 1, resolution: "Suplente elegible según plantilla congelada" });
    for (let round = 1; round <= 3; round++) {
      for (const m of await db.select().from(s.matches).where(and(eq(s.matches.tournamentId, t.id), eq(s.matches.round, round)))) {
        if (m.status !== "official" && m.regAId && m.regBId) await correctResult(db, { matchId: m.id, scoreA: 2, scoreB: 0, actorId: 1, reason: "acta" });
      }
    }
    const still = await latest();
    expect(still.version).toBe(before.version);
    expect(still.data).toEqual(before.data);
    const next = await publishStandings(db, season.id, 1);
    expect(next.version).toBe(before.version + 1);
    expect(next.data).not.toEqual(before.data);
  });
});

describe("Permisos", () => {
  it("staff gestiona contenido y resultados, pero no publica normativa ni gestiona usuarios", () => {
    expect(can("staff", "news.publish")).toBe(true);
    expect(can("staff", "disputes.resolve")).toBe(true);
    expect(can("staff", "rules.publish")).toBe(false);
    expect(can("staff", "users.manage")).toBe(false);
    expect(can("staff", "games.edit")).toBe(false);
    expect(can("admin", "users.manage")).toBe(true);
    expect(can("player", "panel.access")).toBe(false);
  });
});

it("solo el correo invitado activa una cuenta y el enlace se consume una vez",async()=>{
 const c=await club("ATA"),g=await game("VAL"),email="plantilla-prueba@example.test",token="1".repeat(32);
 await db.insert(s.invites).values({token,clubId:c.id,gameId:g.id,email,expiresAt:new Date(Date.now()+60000)});
 const person={nick:"alta-invitada",email,pw:"UnaPruebaLocal123!",minor:false};
 expect(await code(()=>onboard(db,{...person,email:"ajeno@example.test"},{kind:"invitation",token}))).toBe("INVITE");
 const id=await onboard(db,person,{kind:"invitation",token});
 expect(id).toBeGreaterThan(0);
 expect(await code(()=>onboard(db,person,{kind:"invitation",token}))).toBe("INVITE");
 const [p]=await db.select().from(s.players).where(eq(s.players.userId,id));
 const [m]=await db.select().from(s.clubMembers).where(eq(s.clubMembers.playerId,p.id));expect(m.clubId).toBe(c.id);
});
it("dos marcadores incompatibles pasan a arbitraje y los mapas se vinculan a la versión oficial",async()=>{
 const t=await newTournament({slots:2}),a=await club("ATA"),b=await club("TER");
 for(const c of [a,b])await registerClub(db,{tournamentId:t.id,clubId:c.id});
 await freezeRosters(db,t.id);
 for(const r of await db.select().from(s.registrations).where(eq(s.registrations.tournamentId,t.id))) await checkIn(db,{registrationId:r.id,at:new Date(+t.checkinClosesAt-1000)});
 await generateBracket(db, t.id, {at:new Date(t.checkinClosesAt.getTime()+1)});const [m]=await db.select().from(s.matches).where(eq(s.matches.tournamentId,t.id));
 await reportResult(db,{matchId:m.id,clubId:a.id,scoreA:2,scoreB:0});await reportResult(db,{matchId:m.id,clubId:b.id,scoreA:0,scoreB:2});
 const [d]=await db.select().from(s.disputes).where(eq(s.disputes.matchId,m.id));expect(d.status).toBe("open");
 const [admin]=await db.select().from(s.users).where(eq(s.users.role,"admin"));
 await resolveDispute(db,{disputeId:d.id,actorId:admin.id,scoreA:2,scoreB:0,resolution:"Revisión de prueba"});
 const [h]=await latestSheets(db,[m.id]);
 expect(await code(()=>recordMaps(db,m.id,h.id,admin.id,[{name:"Ascent",pick:"A",winner:"B"}]))).toBe("MAPS");
 await recordMaps(db,m.id,h.id,admin.id,[{name:"Ascent",pick:"A",winner:"A"},{name:"Bind",pick:"B",winner:"A"}]);
 expect((await latestSheets(db,[m.id]))[0].mapSheet).toHaveLength(2);
 const roster=await sheetRoster(db,m.regAId!,m.regBId!);
 const line=(id:number)=>({playerId:id,kills:12,deaths:0,assists:6});
 const picked=[m.regAId,m.regBId].map(id=>roster.find(p=>p.registration===id)!);
 const lines=picked.map(p=>line(p.id));
 expect(await code(()=>savePlayerLines(db,m.id,h.id,sheetTag(null),[...lines,line(-1)],admin.id))).toBe("LINES");
 await savePlayerLines(db,m.id,h.id,sheetTag(null),lines,admin.id);
 const totals=await gamePlayerTotals(db,t.gameId);
 expect(totals.some(p=>picked.some(x=>x.nick===p.nick)&&p.kills===12&&p.deaths===0&&p.assists===6)).toBe(true);
 expect(await code(()=>savePlayerLines(db,m.id,h.id,sheetTag(null),lines,admin.id))).toBe("STALE");
 await correctResult(db,{matchId:m.id,actorId:admin.id,scoreA:0,scoreB:2,reason:"Rectificación de prueba"});
 expect((await latestSheets(db,[m.id]))[0].mapSheet).toBeNull();
 expect((await latestSheets(db,[m.id]))[0].playerSheet).toBeNull();
 expect(await gamePlayerTotals(db,t.gameId)).toHaveLength(0);
 expect(await code(()=>recordMaps(db,m.id,h.id,admin.id,[]))).toBe("STALE");
});

it("el responsable solo recibe ficha y capitanía al admitirse su club", async () => {
  const g = await game("VAL");
  const userId = await onboard(db, {nick: "solicitante-club", email: "club-pendiente@example.test", pw: "UnaPruebaLocal123!", minor: false}, {
    kind: "club", foundedOn:"2020-03-14", name: "Club municipal de prueba", tag: "CMP", game: g.id, application: "Solicitud del responsable de un club."
  });
  const [application] = await db.select().from(s.clubApplicants).where(eq(s.clubApplicants.userId,userId));
  const [createdClub] = await db.select().from(s.clubs).where(eq(s.clubs.id,application.clubId));
  expect(createdClub.foundedOn).toBe("2020-03-14");
  const profile = () => db.select().from(s.players).where(eq(s.players.userId,userId));
  expect(await profile()).toHaveLength(0);
  await db.transaction(async tx => {
    await tx.update(s.clubs).set({admission:"approved"}).where(eq(s.clubs.id,application.clubId));
    await activateRepresentative(tx,application.clubId);
  });
  const [captain] = await profile();
  const [membership] = await db.select().from(s.clubMembers).where(eq(s.clubMembers.playerId,captain.id));
  expect(membership).toMatchObject({clubId:application.clubId,gameId:g.id,role:"captain"});
});

it("aísla la conversación si cambia el rival y conserva un solo envío al reintentar",async()=>{
  const t=await newTournament({slots:4});
  for(const tag of ["ATA","TER","FAR"])await registerClub(db,{tournamentId:t.id,clubId:(await club(tag)).id});
  await freezeRosters(db,t.id);
  const regs=await db.select().from(s.registrations).where(eq(s.registrations.tournamentId,t.id));
  for(const r of regs)await checkIn(db,{registrationId:r.id,at:new Date(+t.checkinClosesAt-60000)});
  await generateBracket(db, t.id, {at:new Date(t.checkinClosesAt.getTime()+1)});
  const m=(await db.select().from(s.matches).where(eq(s.matches.tournamentId,t.id))).find(m=>m.regAId&&m.regBId)!;
  const third=regs.find(r=>r.id!==m.regAId&&r.id!==m.regBId)!;
  const member=async(id:number)=>(await db.select().from(s.registrationRoster).where(eq(s.registrationRoster.registrationId,id)))[0].playerId;
  const a=await member(m.regAId!), b=await member(m.regBId!), c=await member(third.id);
  const original=await readRoom(db,a,m.id),key=roomKey(original!.room),req=randomUUID();
  expect(await readRoom(db,c,m.id)).toBeNull();
  expect(await sendToRoom(db,c,m.id,key,randomUUID(),"fuera")).toBeTruthy();
  expect(await sendToRoom(db,a,m.id,key,req,"Primer rival")).toBeNull();
  expect(await sendToRoom(db,a,m.id,key,req,"Primer rival")).toBeNull();
  expect((await readRoom(db,b,m.id))?.messages.map(x=>x.body)).toEqual(["Primer rival"]);
  const [referee]=await db.select().from(s.users).where(eq(s.users.role,"admin"));
  const staff={staffId:referee.id};expect((await readRoom(db,staff,m.id))?.messages[0].body).toBe("Primer rival");
  expect(await sendToRoom(db,staff,m.id,key,randomUUID(),"Aviso arbitral")).toBeNull();
  expect((await readRoom(db,a,m.id))?.messages.at(-1)).toMatchObject({team:"Organización",body:"Aviso arbitral"});
  await db.update(s.matches).set({regBId:third.id}).where(eq(s.matches.id,m.id));
  expect(await readRoom(db,b,m.id)).toBeNull();
  expect((await readRoom(db,c,m.id))?.messages).toEqual([]);
  expect(await sendToRoom(db,a,m.id,key,randomUUID(),"Borrador anterior")).toBeTruthy();
});

it("abona el título una vez, lo reasigna al corregir la final y conserva la participación",async()=>{
  const {balance}=await import("@/lib/kekos");
  const t=await newTournament({slots:2}), m=await playToFinal(t,["ATA","TER"]);
  const [p]=await db.select().from(s.registrationRoster).where(and(eq(s.registrationRoster.registrationId,m.regAId!),eq(s.registrationRoster.role,"starter")));
  const wallet={kind:"player" as const,id:p.playerId};
  const before=(await balance(db,wallet)).earned;
  await correctResult(db,{matchId:m.id,scoreA:2,scoreB:1,actorId:1,reason:"Verificación de participación"});
  expect((await balance(db,wallet)).earned-before).toBe(22);
  await correctResult(db,{matchId:m.id,scoreA:1,scoreB:2,actorId:1,reason:"Corrección de marcador"});
  expect((await balance(db,wallet)).earned-before).toBe(7);
  await db.insert(s.matches).values({tournamentId:t.id,round:3,position:0,bestOf:3,status:"official",regAId:m.regAId,regBId:m.regBId});
  expect((await balance(db,wallet)).earned-before).toBe(9);
  await db.insert(s.matches).values({tournamentId:t.id,round:4,position:0,bestOf:3,status:"official",regAId:m.regAId});
  expect((await balance(db,wallet)).earned-before).toBe(9);
});

it("una baja o una revocación retira el acceso aunque quede una convocatoria histórica",async()=>{
 const {admitted}=await import("@/lib/membership");
 const t=await newTournament({slots:2}), m=await playToFinal(t,["ATA","TER"]);
 const [r]=await db.select().from(s.registrations).where(eq(s.registrations.id,m.regAId!));
 const [frozen]=await db.select().from(s.registrationRoster).where(eq(s.registrationRoster.registrationId,r.id));
 const [member]=await db.select().from(s.clubMembers).where(and(eq(s.clubMembers.playerId,frozen.playerId),eq(s.clubMembers.gameId,t.gameId),isNull(s.clubMembers.leftAt)));
 await db.transaction(async tx=>{
   await tx.update(s.clubs).set({admission:"revoked"}).where(eq(s.clubs.id,r.clubId));
   const {playerRooms}=await import("@/lib/match-chat");
   expect(await playerRooms(tx,frozen.playerId,{match:m.id})).toHaveLength(0);
   await tx.update(s.clubs).set({admission:"approved"}).where(eq(s.clubs.id,r.clubId));
   expect(await playerRooms(tx,frozen.playerId,{match:m.id})).toHaveLength(1);
   await tx.update(s.clubMembers).set({leftAt:new Date()}).where(eq(s.clubMembers.id,member.id));
   expect(await playerRooms(tx,frozen.playerId,{match:m.id})).toHaveLength(0);
   await tx.update(s.clubMembers).set({leftAt:null}).where(eq(s.clubMembers.id,member.id));
   const [applicant]=await tx.insert(s.users).values({email:"solicitud-prueba@demo.test",passwordHash:"sin-login"}).returning();
   await tx.insert(s.creatorProfiles).values({userId:applicant.id,status:"pending",channel:"https://demo.test",followers:5,proposal:"Copa"});
   expect(await admitted(tx,applicant.id)).toBe(false);
   await tx.update(s.creatorProfiles).set({status:"approved"}).where(eq(s.creatorProfiles.userId,applicant.id));
   expect(await admitted(tx,applicant.id)).toBe(true);
   await tx.update(s.creatorProfiles).set({status:"revoked"}).where(eq(s.creatorProfiles.userId,applicant.id));
   expect(await admitted(tx,applicant.id)).toBe(false);
 });
});
