import { and, eq, isNull, sql } from "drizzle-orm";
import type { DB } from "../src/db";
import * as s from "../src/db/schema";
import {
  registerClub,
  freezeRosters,
  checkIn,
  generateBracket,
  reportResult,
  publishStandings,
} from "../src/lib/competition";
import {
  recordMaps,
  latestSheets,
  type PlayedMap,
} from "../src/lib/map-sheets";
import {
  savePlayerLines,
  sheetRoster,
  sheetTag,
} from "../src/lib/player-lines";
import sharp from "sharp";
import { randomUUID } from "node:crypto";
import { hashPassword } from "../src/lib/password";
import { previewPassword, previewRoles } from "../src/lib/creator-demo";

const lineup = [
  ["Vigilia Norte", "VGN"],
  ["Senda Polar", "SDP"],
  ["Calima Sur", "CMS"],
  ["Puerto Ámbar", "PAM"],
  ["Umbral de Sal", "UDS"],
  ["Mirador Rojo", "MIR"],
  ["Faro de Tiza", "FDT"],
  ["Prisma Cobalto", "PCB"],
  ["Marea Seca", "MSC"],
  ["Lince Boreal", "LBO"],
  ["Brigada Mirlo", "BMI"],
  ["Horizonte Cero", "HC0"],
  ["Risco Oeste", "RSO"],
  ["Taller de Niebla", "TDN"],
  ["Delta Nueve", "DL9"],
  ["Sierra Lunar", "SLU"],
];
export async function seedInvitational(db: DB) {
  await db.transaction(async (tx) => {
    const slug = "masters-medianoche";
    await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${slug}))`);
    const [game] = await tx
      .select()
      .from(s.games)
      .where(eq(s.games.slug, "valorant"));
    const [org] = await tx
      .select()
      .from(s.users)
      .where(eq(s.users.email, previewRoles.organizacion.email));
    const [existing] = await tx
      .select({ id: s.seasons.id, closed: s.seasons.closedAt })
      .from(s.tournaments)
      .innerJoin(s.seasons, eq(s.seasons.id, s.tournaments.seasonId))
      .where(
        and(
          eq(s.tournaments.slug, slug),
          eq(s.seasons.name, "Invitacional Medianoche"),
        ),
      );
    if (existing) {
      if (!existing.closed)
        await publishStandings(tx, existing.id, org.id, true);
      return;
    }
    const [rule] = await tx
      .select()
      .from(s.rules)
      .where(
        and(eq(s.rules.gameId, game.id), eq(s.rules.version, "Apertura 1.0")),
      );
    const start = Date.now() - 86400000;
    const [season] = await tx
      .insert(s.seasons)
      .values({
        gameId: game.id,
        name: "Invitacional Medianoche",
        year: new Date(start).getFullYear(),
        finalsAt: new Date(start),
      })
      .returning();
    const [t] = await tx
      .insert(s.tournaments)
      .values({
        slug,
        name: "Masters de Medianoche",
        gameId: game.id,
        seasonId: season.id,
        rulesId: rule.id,
        points: { "1": 100, "2": 65, "3": 35 },
        slots: 16,
        bestOf: 3,
        status: "registration",
        startsAt: new Date(start),
        registrationClosesAt: new Date(start - 86400000),
        checkinClosesAt: new Date(start - 600000),
      })
      .returning();
    const entrants = new Map<number, number>();
    for (const [name, tag] of lineup) {
      const [club] = await tx
        .insert(s.clubs)
        .values({
          name,
          slug: "medianoche-" + tag.toLowerCase(),
          tag,
          admission: "approved",
          application: "Club ficticio invitado al Masters de Medianoche.",
        })
        .returning();
      const players = await tx
        .insert(s.players)
        .values(
          ["Arce", "Cuervo", "Índigo", "Junco", "Mistral"].map((n) => ({
            nick: tag + "_" + n,
            mainGameId: game.id,
          })),
        )
        .returning();
      await tx.insert(s.clubMembers).values(
        players.map((p, i) => ({
          clubId: club.id,
          playerId: p.id,
          gameId: game.id,
          role: i === 0 ? ("captain" as const) : ("player" as const),
        })),
      );
      const reg = await registerClub(tx, {
        tournamentId: t.id,
        clubId: club.id,
        starterIds: players.map((p) => p.id),
        now: new Date(+t.registrationClosesAt - 3600000),
      });
      entrants.set(reg.id, club.id);
    }
    await freezeRosters(tx, t.id, t.registrationClosesAt);
    for (const id of entrants.keys())
      await checkIn(tx, {
        registrationId: id,
        at: new Date(+t.checkinClosesAt - 60000),
      });
    await generateBracket(tx, t.id, {at:new Date(t.checkinClosesAt.getTime()+1)});
    for (let round = 1; round <= 4; round++) {
      const matches = await tx
        .select()
        .from(s.matches)
        .where(
          and(eq(s.matches.tournamentId, t.id), eq(s.matches.round, round)),
        )
        .orderBy(s.matches.position);
      for (const m of matches) {
        if (!m.regAId || !m.regBId) throw Error("Cruce sin equipos");
        const aWins = m.regAId < m.regBId,
          loser = round === 4 || m.position % 2 === 1 ? 1 : 0;
        for (const reg of [m.regAId, m.regBId])
          await reportResult(tx, {
            matchId: m.id,
            clubId: entrants.get(reg)!,
            scoreA: aWins ? 2 : loser,
            scoreB: aWins ? loser : 2,
          });
        const [act] = await latestSheets(tx, [m.id]);
        const sheet: PlayedMap[] = ["Haven", "Ascent", "Bind"]
          .slice(0, 2 + loser)
          .map((name, i) => ({
            name,
            pick: i === 0 ? "A" : i === 1 ? "B" : "decider",
            winner: (i === 1 && loser ? !aWins : aWins) ? "A" : "B",
          }));
        await recordMaps(tx, m.id, act.id, org.id, sheet);
        const roster = await sheetRoster(tx, m.regAId, m.regBId);
        const lines = roster.map((p, i) => {
          const won = (p.registration === m.regAId) === aWins,
            base = (2 + loser) * 10 + (i % 5);
          return {
            playerId: p.id,
            kills: base + (won ? 6 : 0),
            deaths: base + (won ? 0 : 6),
            assists: 7 + (i % 5) + round,
          };
        });
        await savePlayerLines(tx, m.id, act.id, sheetTag(null), lines, org.id);
      }
    }
    await publishStandings(tx, season.id, org.id, true);
    await tx.insert(s.sponsors).values(
      ["Lumen Relay", "Faro Studio"].map((name, i) => ({
        name,
        tier: i === 0 ? ("principal" as const) : ("colaborador" as const),
        url: "/contacto#marcas",
        placement: "valorant/" + slug,
      })),
    );
  });
}

export async function seedFinalRoom(db: DB) {
  await db.transaction(async (tx) => {
    const marker = "demo_medianoche_final_v1";
    await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${marker}))`);
    if (
      (
        await tx
          .select({ id: s.auditLog.id })
          .from(s.auditLog)
          .where(eq(s.auditLog.action, marker))
          .limit(1)
      ).length
    )
      return;
    const [final] = await tx
      .select({ m: s.matches, starts: s.tournaments.startsAt })
      .from(s.matches)
      .innerJoin(s.tournaments, eq(s.tournaments.id, s.matches.tournamentId))
      .where(
        and(
          eq(s.tournaments.slug, "masters-medianoche"),
          isNull(s.matches.nextMatchId),
        ),
      );
    const m = final?.m;
    if (!m?.regAId || !m.regBId || m.status !== "official")
      throw Error("Falta el acta de la final de Medianoche");
    const captains = [
      {
        nick: "VGN_Arce",
        email: previewRoles.vigilia.email,
        body: "Vigilia Norte tiene a sus cinco titulares en sala. ¿Preparados para Haven?",
      },
      {
        nick: "SDP_Arce",
        email: previewRoles.senda.email,
        body: "Senda Polar lista. Buena final a todos.",
      },
    ];
    for (const [i, cap] of captains.entries()) {
      const [p] = await tx
        .select({ id: s.players.id, club: s.clubMembers.clubId })
        .from(s.players)
        .innerJoin(s.clubMembers, eq(s.clubMembers.playerId, s.players.id))
        .where(
          and(
            eq(s.players.nick, cap.nick),
            eq(s.clubMembers.role, "captain"),
            isNull(s.clubMembers.leftAt),
          ),
        );
      const [u] = await tx
        .insert(s.users)
        .values({
          email: cap.email,
          passwordHash: hashPassword(previewPassword),
        })
        .returning();
      await tx
        .update(s.players)
        .set({ userId: u.id })
        .where(eq(s.players.id, p.id));
      await tx
        .insert(s.matchMessages)
        .values({
          matchId: m.id,
          regAId: m.regAId,
          regBId: m.regBId,
          authorId: p.id,
          clubId: p.club,
          requestId: randomUUID(),
          body: cap.body,
          createdAt: new Date(+final.starts + i * 60000),
        });
      if (i === 0) {
        const artwork = `<svg xmlns="http://www.w3.org/2000/svg" width="960" height="420" viewBox="0 0 960 420"><rect width="960" height="420" fill="#151c20"/><rect x="50" y="46" width="8" height="326" fill="#c5ff52"/><g font-family="Arial,sans-serif" fill="#f4f4ec"><text x="86" y="94" font-size="28" fill="#c5ff52">FASE1  /  MASTERS DE MEDIANOCHE</text><text x="86" y="157" font-size="38">Gran final de VALORANT</text><text x="86" y="238" font-weight="bold" font-size="48">Vigilia Norte  ${m.scoreA} – ${m.scoreB}  Senda Polar</text><text x="86" y="315" font-size="26">Haven · Ascent · Bind</text><text x="86" y="365" font-size="21" fill="#b6c4c8">Marcador de demostración · Clubes y participantes ficticios</text></g></svg>`;
        const image = (
          await sharp(Buffer.from(artwork)).webp({ quality: 88 }).toBuffer()
        ).toString("base64");
        await tx
          .insert(s.matchShots)
          .values({
            matchId: m.id,
            regA: m.regAId,
            regB: m.regBId,
            uploader: u.id,
            caption: "Marcador de ejemplo · Gran final de Medianoche",
            image,
          });
      }
    }
    await tx
      .insert(s.auditLog)
      .values({ action: marker, entity: "match", entityId: m.id });
  });
}
