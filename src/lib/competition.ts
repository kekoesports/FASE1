import {startersPerTeam} from "./roster-policy";
import {hostEnabled} from "./cs2-config";
import { notifyMatchStart } from "./notifications";
import {serverRooms} from "@/db/schema";
import {confirmed,vetoOrder} from "./room-prep";
import { generateWeekly,syncWeekly,weeklyPlaces } from "./weekly";
import { validSeriesScore } from "./series-score";
/**
 * Núcleo de competición.
 *
 * Todas las operaciones que cambian el estado oficial se ejecutan dentro de una
 * transacción y bloquean las filas afectadas (SELECT … FOR UPDATE). Un resultado
 * oficial, el avance del cuadro, los trofeos y los eventos pendientes de envío se
 * confirman juntos o no se confirma nada.
 */
import { and, asc, eq, inArray, isNull, sql, desc } from "drizzle-orm";
import type { DB } from "@/db";
import {
  games,tournaments, registrations, registrationRoster, clubMembers, matches, resultProposals,
  disputes, resultHistory, trophies, trophyTypes, outbox, auditLog, seasons,
  users, standingsVersions, clubs, players, notifications, type StandingRow,
} from "@/db/schema";

export class DomainError extends Error {
  constructor(public code: string, message: string, public detail?: unknown) {
    super(message);
  }
}

type Tx = Parameters<Parameters<DB["transaction"]>[0]>[0];
type Exec = DB | Tx;

// ── Inscripción ─────────────────────────────────────────────────
export async function registerClub(db: Exec, input: { tournamentId: number; clubId: number; starterIds?: number[]; benchIds?:number[]; updateRoster?: boolean; now?: Date }) {
  const now = input.now ?? new Date();
  return db.transaction(async (tx) => {
    // Bloquear el torneo serializa las inscripciones: dos capitanes no pueden ocupar la misma plaza
    const [t] = await tx.select().from(tournaments).where(eq(tournaments.id, input.tournamentId)).for("update");
    if (!t) throw new DomainError("NOT_FOUND", "El torneo no existe.");
    if (t.status !== "registration") throw new DomainError("CLOSED", "La inscripción no está abierta.");
    if (now > t.registrationClosesAt) throw new DomainError("CLOSED", "El plazo de inscripción ha terminado.");
    const [{ n }] = await tx.select({ n: sql<number>`count(*)::int` }).from(registrations)
      .where(and(eq(registrations.tournamentId, t.id), sql`${registrations.status} <> 'withdrawn'`));
    const [existing]=await tx.select().from(registrations).where(and(eq(registrations.clubId,input.clubId),eq(registrations.tournamentId,t.id)));
    const updating=existing?.status==="registered" && input.updateRoster;
    if (!updating) {
      const [club] = await tx.select({admission: clubs.admission}).from(clubs).where(eq(clubs.id,input.clubId)).for("share");
      if (club?.admission !== "approved") throw new DomainError("ADMISSION", "FASE1 debe aprobar la solicitud del club antes de inscribirse.");
    }
    if (!updating && n >= t.slots) throw new DomainError("FULL", "No quedan plazas.");
    const members = await tx.select().from(clubMembers)
      .where(and(eq(clubMembers.clubId, input.clubId), eq(clubMembers.gameId, t.gameId), isNull(clubMembers.leftAt)));
    if (members.length < startersPerTeam) throw new DomainError("ROSTER", "El club necesita al menos 5 jugadores en este juego.");
    if (input.starterIds && (new Set(input.starterIds).size !== startersPerTeam || input.starterIds.length !== startersPerTeam || input.starterIds.some(id => !members.some(m => m.playerId === id)))) throw new DomainError("ROSTER", "Elige cinco titulares de tu equipo.");
    const bench=input.benchIds;
    if(bench&&((bench.length>0&&!input.starterIds)||bench.length>t.benchLimit||new Set(bench).size!==bench.length||bench.some(id=>!members.some(m=>m.playerId===id)||input.starterIds?.includes(id))))throw new DomainError("BENCH",`Elige hasta ${t.benchLimit} suplentes distintos de los titulares.`);
    if(existing && (updating || existing.status==="withdrawn")){
      const [updated]=await tx.update(registrations).set({status:"registered",benchIds:bench??null,starterIds:input.starterIds??null,checkedInAt:null}).where(eq(registrations.id,existing.id)).returning();
      return updated;
    }
    const [{seed}]=await tx.select({seed:sql<number>`coalesce(max(seed),0)::int + 1`}).from(registrations).where(eq(registrations.tournamentId,t.id));
    const [reg] = await tx.insert(registrations)
      .values({ tournamentId: t.id, clubId: input.clubId, seed, benchIds:bench, starterIds: input.starterIds })
      .onConflictDoNothing().returning();
    if (!reg) throw new DomainError("DUPLICATE", "El club ya está inscrito.");
    return reg;
  });
}

/** Congela la plantilla de cada inscripción con los miembros activos del club en ese juego. */
export async function freezeRosters(db: Exec, tournamentId: number, now = new Date()) {
  return db.transaction(async (tx) => {
    const [t] = await tx.select().from(tournaments).where(eq(tournaments.id, tournamentId)).for("update");
    if (!t) throw new DomainError("NOT_FOUND", "El torneo no existe.");
    if (t.status !== "registration") throw new DomainError("PHASE", "La inscripción ya está cerrada.");
    const regs = await tx.select().from(registrations)
      .where(and(eq(registrations.status, "registered"), eq(registrations.tournamentId, tournamentId), isNull(registrations.rosterFrozenAt)));
    for (const r of regs) {
      const members = await tx.select().from(clubMembers)
        .where(and(eq(clubMembers.clubId, r.clubId), eq(clubMembers.gameId, t.gameId), isNull(clubMembers.leftAt)))
        .orderBy(asc(clubMembers.joinedAt), asc(clubMembers.id));
      if (members.length < startersPerTeam || r.starterIds?.some(id => !members.some(m => m.playerId === id))) throw new DomainError("ROSTER", "Revisa la plantilla antes del cierre.");
      const starters=r.starterIds??members.slice(0,startersPerTeam).map(m=>m.playerId);
      const reserves=r.benchIds??members.filter(m=>!starters.includes(m.playerId)).slice(0,t.benchLimit).map(m=>m.playerId);
      if(reserves.some(id=>!members.some(m=>m.playerId===id)))throw new DomainError("ROSTER","Un suplente ha salido del club.");
      await tx.insert(registrationRoster).values(members.filter(m=>starters.includes(m.playerId)||reserves.includes(m.playerId)).map((m, i) => ({
          registrationId: r.id, playerId: m.playerId, role: ((r.starterIds ? r.starterIds.includes(m.playerId) : i < startersPerTeam) ? "starter" : "sub") as "starter" | "sub",
        }))).onConflictDoNothing();
      await tx.update(registrations).set({ rosterFrozenAt: now }).where(eq(registrations.id, r.id));
      const captains = members.filter(member => member.role === "captain");
      if (captains.length) {
        const deadline = t.checkinClosesAt.toLocaleString("es-ES", {
          dateStyle: "long", timeStyle: "short", timeZone: t.timezone,
        });
        await tx.insert(notifications).values(captains.map(member => ({
          playerId: member.playerId,
          kind: "checkin_open",
          title: "Check-in abierto · " + t.name,
          body: `Revisa los cinco titulares y confirma la asistencia antes del ${deadline} (${t.timezone}).`,
          dedupeKey: `checkin:${member.playerId}:${r.id}`,
        }))).onConflictDoNothing();
      }
    }
    if (t.status === "registration") await tx.update(tournaments).set({ status: "checkin" }).where(eq(tournaments.id, t.id));
    return regs.length;
  });
}

/** Check-in. El límite es inclusivo: llegar exactamente a la hora de cierre cuenta. */
export async function checkIn(db: Exec, input: { registrationId: number; at?: Date }) {
  const at = input.at ?? new Date();
  return db.transaction(async (tx) => {
    const [lookup] = await tx.select().from(registrations).where(eq(registrations.id, input.registrationId));
    if (!lookup) throw new DomainError("NOT_FOUND", "La inscripción no existe.");
    const [t] = await tx.select().from(tournaments).where(eq(tournaments.id, lookup.tournamentId)).for("update");
    const [r] = await tx.select().from(registrations).where(eq(registrations.id, input.registrationId)).for("update");
    if (!r) throw new DomainError("NOT_FOUND", "La inscripción no existe.");
    if (t.status !== "checkin" || !r.rosterFrozenAt || !["registered","checked_in"].includes(r.status)) throw new DomainError("PHASE", "La inscripción no está en fase de check-in.");
    if (at.getTime() > t.checkinClosesAt.getTime()) throw new DomainError("LATE", "El check-in ya ha cerrado.");
    if (r.status === "checked_in") return r;
    const [u] = await tx.update(registrations).set({ status: "checked_in", checkedInAt: at })
      .where(eq(registrations.id, r.id)).returning();
    return u;
  });
}

// ── Cuadro de eliminación simple ────────────────────────────────
export async function generateBracket(db: Exec, tournamentId: number, options: { at?: Date; early?: {actorId:number; reason:string} } = {}) {
  return db.transaction(async (tx) => {
    const [t] = await tx.select().from(tournaments).where(eq(tournaments.id, tournamentId)).for("update");
    if (t?.status !== "checkin") throw new DomainError("PHASE", "Abre el check-in antes de generar el cuadro.");
    const now = options.at ?? new Date();
    const early = options.early;
    if (early) {
      const [actor] = await tx.select({role:users.role}).from(users).where(eq(users.id,early.actorId));
      if (actor?.role !== "admin") throw new DomainError("FORBIDDEN","Solo ADMIN puede adelantar el cierre.");
      if (!early.reason.trim() || early.reason.length>500) throw new DomainError("REASON","Escribe un motivo de hasta 500 caracteres.");
      if (now > t.checkinClosesAt) throw new DomainError("EXPIRED","El plazo ha vencido. Publica el cuadro con el cierre ordinario.");
    } else if (now <= t.checkinClosesAt) {
      throw new DomainError("CHECKIN_OPEN","El plazo de check-in sigue abierto.");
    }
    const existing = await tx.select({ id: matches.id }).from(matches).where(eq(matches.tournamentId, tournamentId)).limit(1);
    if (existing.length) throw new DomainError("EXISTS", "El cuadro ya está generado.");
    const regs = await tx.select().from(registrations)
      .where(and(eq(registrations.tournamentId, tournamentId), eq(registrations.status, "checked_in")))
      .orderBy(asc(registrations.seed),asc(registrations.id));
    if (regs.length < 2) throw new DomainError("FEW", "Hacen falta al menos dos clubes con check-in.");
    // Los clubes inscritos sin check-in quedan como no presentados
    const absent = await tx.update(registrations).set({ status: early ? "early_closed" : "no_show" })
      .where(and(eq(registrations.tournamentId, tournamentId), eq(registrations.status, "registered"))).returning({club:registrations.clubId});
    if (early) {
      const affected = absent.map(r=>r.club);
      await tx.insert(auditLog).values({actorId:early.actorId,entity:"tournament",entityId:t.id,action:"checkin_closed_early",
        data:{reason:early.reason.trim(),deadline:t.checkinClosesAt.toISOString(),confirmed:regs.map(r=>r.clubId),affected}});
      if(affected.length){
        const captains=await tx.select({playerId:clubMembers.playerId}).from(clubMembers).where(and(
          inArray(clubMembers.clubId,affected),eq(clubMembers.gameId,t.gameId),eq(clubMembers.role,"captain"),isNull(clubMembers.leftAt)));
        if(captains.length)await tx.insert(outbox).values(captains.map(c=>({kind:"checkin_closed_early",payload:{playerId:c.playerId,
          title:"Cierre anticipado · "+t.name,body:early.reason.trim()},dedupeKey:"cierre:"+t.id+":"+c.playerId}))).onConflictDoNothing();
      }
    }

    if(t.format!=="single")return generateWeekly(tx,t,regs.map(r=>r.id));
    const size = 2 ** Math.ceil(Math.log2(regs.length));
    const rounds = Math.log2(size);
    const order = seedOrder(size); // 1 contra size, 2 contra size-1…
    // Crear partidos de la última ronda a la primera para conocer el siguiente
    const ids: Record<string, number> = {};
    for (let round = rounds; round >= 1; round--) {
      const count = size / 2 ** round;
      for (let pos = 0; pos < count; pos++) {
        const next = round < rounds ? ids[`${round + 1}:${Math.floor(pos / 2)}`] : null;
        const [m] = await tx.insert(matches).values({
          tournamentId, round, position: pos, bestOf: t.bestOf,
          nextMatchId: next, nextSlot: next ? (pos % 2 === 0 ? "a" : "b") : null,
          scheduledAt: new Date(t.startsAt.getTime() + (round - 1) * 2 * 3600_000),
          heldForBroadcast: round === rounds && t.broadcastFinal,
        }).returning();
        ids[`${round}:${pos}`] = m.id;
      }
    }
    // Colocar cabezas de serie en primera ronda y resolver BYE
    for (let pos = 0; pos < size / 2; pos++) {
      const a = regs[order[pos * 2] - 1];
      const b = regs[order[pos * 2 + 1] - 1];
      const id = ids[`1:${pos}`];
      await tx.update(matches).set({
        regAId: a?.id ?? null, regBId: b?.id ?? null, status: a && b ? "scheduled" : "pending",
      }).where(eq(matches.id, id));
      if (a && !b) await advance(tx, id, a.id);
    }
    await tx.update(tournaments).set({ status: "live" }).where(eq(tournaments.id, tournamentId));
    return { rounds, size };
  });
}

function seedOrder(size: number): number[] {
  let order = [1, 2];
  while (order.length < size) {
    const n = order.length * 2 + 1;
    order = order.flatMap((s) => [s, n - s]);
  }
  return order;
}

async function advance(tx: Tx, matchId: number, winnerRegId: number) {
  const [m] = await tx.select().from(matches).where(eq(matches.id, matchId));
  await tx.update(matches).set({ winnerRegId, status: "official", officialAt: new Date() }).where(eq(matches.id, matchId));
  if (m.nextMatchId) await placeInNext(tx, m.nextMatchId, m.nextSlot as "a" | "b", winnerRegId);
}

async function placeInNext(tx: Tx, nextId: number, slot: "a" | "b", regId: number | null) {
  const [n] = await tx.select().from(matches).where(eq(matches.id, nextId)).for("update");
  const patch = slot === "a" ? { regAId: regId } : { regBId: regId };
  const a = slot === "a" ? regId : n.regAId;
  const b = slot === "b" ? regId : n.regBId;
  await tx.update(matches).set({ ...patch, status: a && b ? "scheduled" : "pending", version: n.version + 1 })
    .where(eq(matches.id, nextId));
}

// ── Retención para emisión e inicio ─────────────────────────────
export async function setHold(db: DB, matchId: number, held: boolean, actorId?: number) {
  return db.transaction(async (tx) => {
    const [m] = await tx.select().from(matches).where(eq(matches.id, matchId)).for("update");
    if (!m) throw new DomainError("NOT_FOUND", "El partido no existe.");
    if (held && (m.status === "live" || m.status === "official" || m.status === "review")) throw new DomainError("STARTED", "El partido ya ha empezado.");
    await tx.update(matches).set({ heldForBroadcast: held, version: m.version + 1 }).where(eq(matches.id, matchId));
    await tx.insert(auditLog).values({ actorId, action: held ? "hold" : "release", entity: "match", entityId: matchId });
  });
}

/** Llamado por el worker a la hora programada. Respeta la retención aunque llegue a la vez. */
export async function startMatch(db: Exec, matchId: number, dueAt?:Date) {
  return db.transaction(async (tx) => {
    const [m] = await tx.select().from(matches).where(eq(matches.id, matchId)).for("update");
    if (!m) return { started: false, reason: "not_found" };
    if(dueAt&&(!m.scheduledAt||m.scheduledAt>dueAt))return {started:false,reason:"rescheduled"};
    if (m.heldForBroadcast) return { started: false, reason: "held" };
    if (m.status !== "scheduled") return { started: false, reason: m.status };
    const [t]=await tx.select().from(tournaments).where(eq(tournaments.id,m.tournamentId));
    if(t.confirmFive){const [game]=await tx.select().from(games).where(eq(games.id,t.gameId));if(game.slug==="counter-strike-2"&&!vetoOrder(m).length)return {started:false,reason:"veto"}}
    if(t.confirmFive){const [g]=await tx.select().from(games).where(eq(games.id,t.gameId));if(g.slug==="counter-strike-2"&&(hostEnabled()|| (await tx.select().from(serverRooms).where(eq(serverRooms.matchId,m.id))).length))return {started:false,reason:"server"};}
    if(t.confirmFive&&!confirmed(m))return {started:false,reason:"lineups"};
    await tx.update(matches).set({ status: "live", version: m.version + 1 }).where(eq(matches.id, matchId));
    await notifyMatchStart(tx,m);
    return { started: true, reason: "ok" };
  });
}

// ── Resultados ──────────────────────────────────────────────────
function validateScore(bestOf: number, a: number, b: number) {
  if (!validSeriesScore(bestOf, a, b)) throw new DomainError("SCORE", `Marcador no válido para una serie al mejor de ${bestOf}.`);
}

async function clubOfReg(tx: Exec, regId: number | null) {
  if (!regId) return null;
  const [r] = await tx.select({ clubId: registrations.clubId }).from(registrations).where(eq(registrations.id, regId));
  return r?.clubId ?? null;
}

/** Un capitán informa del resultado. Si el rival ya informó lo mismo, se confirma. */
export async function reportResult(db: Exec, input: { matchId: number; clubId: number; scoreA: number; scoreB: number }) {
  return db.transaction(async (tx) => {
    const [m] = await tx.select().from(matches).where(eq(matches.id, input.matchId)).for("update");
    if (!m) throw new DomainError("NOT_FOUND", "El partido no existe.");
    const [edition]=await tx.select().from(tournaments).where(eq(tournaments.id,m.tournamentId));
    if(edition.confirmFive&&!confirmed(m))throw new DomainError("FIVE","Ambas capitanías deben confirmar los cinco titulares.");
    if(edition.confirmFive){const [game]=await tx.select().from(games).where(eq(games.id,edition.gameId));if(game.slug==="counter-strike-2"&&hostEnabled()&&m.status==="scheduled")throw new DomainError("SERVER","Primero deben conectarse los diez titulares.");if(game.slug==="counter-strike-2"&&!vetoOrder(m).length)throw new DomainError("VETO","Completad el veto de mapas antes de registrar el resultado.");}
    if ((await tx.select().from(serverRooms).where(eq(serverRooms.matchId,m.id))).some(r=>r.state!=="ready") && !m.officialAt)throw new DomainError("SERVER","La sala espera la asistencia o el arbitraje de organización.");
    validateScore(m.bestOf, input.scoreA, input.scoreB);
    const [ca, cb] = [await clubOfReg(tx, m.regAId), await clubOfReg(tx, m.regBId)];
    if (input.clubId !== ca && input.clubId !== cb) throw new DomainError("FORBIDDEN", "Tu club no juega este partido.");
    if (m.status === "official") throw new DomainError("OFFICIAL", "El resultado ya es oficial.");
    if (m.status === "review") throw new DomainError("REVIEW", "Hay una reclamación abierta.");
    const pending = await tx.select().from(resultProposals)
      .where(and(eq(resultProposals.matchId, m.id), eq(resultProposals.status, "pending"), eq(resultProposals.source, "captain")));
    const rival = pending.filter(p=>p.submittedByClubId!==input.clubId).sort((a,b)=>b.id-a.id)[0];
    const outdated=pending.filter(p=>p.id!==rival?.id).map(p=>p.id);
    if(outdated.length)await tx.update(resultProposals).set({status:"superseded"}).where(inArray(resultProposals.id,outdated));
    const [p] = await tx.insert(resultProposals).values({
      matchId: m.id, source: "captain", submittedByClubId: input.clubId, scoreA: input.scoreA, scoreB: input.scoreB,
    }).returning();
    if (rival && rival.scoreA === input.scoreA && rival.scoreB === input.scoreB) {
      await tx.update(resultProposals).set({ status: "accepted" }).where(inArray(resultProposals.id, [rival.id, p.id]));
      return applyOfficialResult(tx, { matchId: m.id, scoreA: input.scoreA, scoreB: input.scoreB, reason: "Confirmado por ambos capitanes" });
    }
    if(rival){
      await tx.insert(disputes).values({matchId:m.id,openedByClubId:input.clubId,reason:"Los capitanes informaron marcadores incompatibles: "+rival.scoreA+"–"+rival.scoreB+" y "+p.scoreA+"–"+p.scoreB+"."}).onConflictDoNothing();
      await tx.update(matches).set({status:"review",version:m.version+1}).where(eq(matches.id,m.id));
    } else {
      const other=ca===input.clubId?cb:ca;
      if(other){
        const captains=await tx.select({id:clubMembers.playerId}).from(clubMembers).where(and(eq(clubMembers.clubId,other),eq(clubMembers.gameId,edition.gameId),eq(clubMembers.role,"captain"),isNull(clubMembers.leftAt)));
        if(captains.length)await tx.insert(notifications).values(captains.map(c=>({
          playerId:c.id,kind:"result_proposed",title:"Resultado por validar · "+edition.name,
          body:"El rival ha presentado un "+p.scoreA+"–"+p.scoreB+". Abre el partido para revisar el acta.",
          dedupeKey:"resultado:"+m.id+":"+p.id+":"+c.id,
        }))).onConflictDoNothing();
      }
    }
    return { changed: false, proposalId: p.id };
  });
}

/** El rival confirma la propuesta del otro capitán. */
export async function confirmProposal(db: Exec, input: { proposalId: number; clubId: number }) {
  return db.transaction(async (tx) => {
    const [ref]=await tx.select({match:resultProposals.matchId}).from(resultProposals).where(eq(resultProposals.id,input.proposalId));
    if(!ref)throw new DomainError("NOT_PENDING","Esa propuesta ya no está pendiente.");
    const [m]=await tx.select().from(matches).where(eq(matches.id,ref.match)).for("update");
    const [p]=await tx.select().from(resultProposals).where(eq(resultProposals.id,input.proposalId)).for("update");
    if(!p||p.status!=="pending")throw new DomainError("NOT_PENDING","Esa propuesta ya no está pendiente.");
    const [ca, cb] = [await clubOfReg(tx, m.regAId), await clubOfReg(tx, m.regBId)];
    if (input.clubId === p.submittedByClubId || (input.clubId !== ca && input.clubId !== cb))
      throw new DomainError("FORBIDDEN", "Solo el club rival puede confirmar.");
    if (m.officialAt || p.source !== "captain") throw new DomainError("OFFICIAL", "La propuesta ya no se puede confirmar.");
    if (m.status === "review") throw new DomainError("REVIEW", "Hay una reclamación abierta.");
    await tx.update(resultProposals).set({ status: "accepted" }).where(eq(resultProposals.id, p.id));
    return applyOfficialResult(tx, { matchId: m.id, scoreA: p.scoreA, scoreB: p.scoreB, reason: "Confirmado por el rival" });
  });
}

/** El rival reclama. El partido pasa a revisión y entra en la cola del árbitro. */
export async function openDispute(db: Exec, input: { matchId: number; clubId: number; reason: string; evidence?: string[] }) {
  return db.transaction(async (tx) => {
    const [m] = await tx.select().from(matches).where(eq(matches.id, input.matchId)).for("update");
    if (!m) throw new DomainError("NOT_FOUND", "El partido no existe.");
    const [ca, cb] = [await clubOfReg(tx, m.regAId), await clubOfReg(tx, m.regBId)];
    if (input.clubId !== ca && input.clubId !== cb) throw new DomainError("FORBIDDEN", "Tu club no juega este partido.");
    await ensureSeasonOpen(tx,m.tournamentId);
    const [d] = await tx.insert(disputes).values({
      matchId: m.id, openedByClubId: input.clubId, reason: input.reason, evidence: input.evidence ?? [],
    }).onConflictDoNothing().returning();
    if (!d) throw new DomainError("DUPLICATE", "Ya hay una reclamación abierta en este partido.");
    await tx.update(matches).set({ status: "review", version: m.version + 1 }).where(eq(matches.id, m.id));
    return d;
  });
}

/** El árbitro resuelve la reclamación fijando el marcador oficial. */
export async function resolveDispute(db: DB, input: { disputeId: number; scoreA: number; scoreB: number; actorId: number; resolution: string }) {
  return db.transaction(async (tx) => {
    const [d] = await tx.select().from(disputes).where(eq(disputes.id, input.disputeId)).for("update");
    if (!d || d.status !== "open") throw new DomainError("NOT_OPEN", "La reclamación no está abierta.");
    await tx.update(disputes).set({ status: "resolved", resolution: input.resolution, resolvedById: input.actorId, resolvedAt: new Date() })
      .where(eq(disputes.id, d.id));
    await tx.update(resultProposals).set({ status: "superseded" })
      .where(and(eq(resultProposals.matchId, d.matchId), eq(resultProposals.status, "pending")));
    await tx.insert(resultProposals).values({ matchId: d.matchId, source: "referee", scoreA: input.scoreA, scoreB: input.scoreB, status: "accepted" });
    const result = await applyOfficialResult(tx, { matchId: d.matchId, scoreA: input.scoreA, scoreB: input.scoreB, actorId: input.actorId, reason: `Reclamación resuelta: ${input.resolution}` });
    const [match] = await tx.select().from(matches).where(eq(matches.id,d.matchId));
    if (!match.regAId || !match.regBId) throw new DomainError("NO_TEAMS","Faltan equipos.");
    const teams = await tx.select({reg:registrations.id, name:clubs.name, player:clubMembers.playerId, edition:tournaments.name})
      .from(registrations).innerJoin(clubs,eq(clubs.id,registrations.clubId))
      .innerJoin(tournaments,eq(tournaments.id,registrations.tournamentId))
      .leftJoin(clubMembers,and(eq(clubMembers.clubId,clubs.id),eq(clubMembers.gameId,tournaments.gameId),eq(clubMembers.role,"captain"),isNull(clubMembers.leftAt)))
      .where(inArray(registrations.id,[match.regAId,match.regBId]));
    const score = `${teams.find(t=>t.reg===match.regAId)?.name} ${input.scoreA}–${input.scoreB} ${teams.find(t=>t.reg===match.regBId)?.name}`;
    const notices = teams.flatMap(t=>t.player == null ? [] : [{playerId:t.player,kind:"dispute_resolved",title:"Reclamación resuelta · "+t.edition,body:score+". "+input.resolution,dedupeKey:`arbitraje:${match.id}:${d.id}:${t.player}`}]);
    if (notices.length) await tx.insert(notifications).values(notices).onConflictDoNothing();
    return result;
  });
}

/**
 * Callback de un proveedor (simulado en esta entrega).
 * - Mismo externalId dos veces: se ignora la segunda.
 * - Callback antiguo, enviado antes de que el resultado fuese oficial: se registra y se ignora.
 */
export async function receiveCallback(db: DB, input: { externalId: string; matchId: number; scoreA: number; scoreB: number; sentAt: Date }) {
  return db.transaction(async (tx) => {
    const [m] = await tx.select().from(matches).where(eq(matches.id, input.matchId)).for("update");
    if (!m) throw new DomainError("NOT_FOUND", "El partido no existe.");
    const [p] = await tx.insert(resultProposals).values({
      matchId: m.id, source: "callback", externalId: input.externalId, providerSentAt: input.sentAt,
      scoreA: input.scoreA, scoreB: input.scoreB,
    }).onConflictDoNothing({ target: resultProposals.externalId }).returning();
    if (!p) return { outcome: "duplicate" as const };
    if (m.status === "official" && m.officialAt && input.sentAt < m.officialAt) {
      await tx.update(resultProposals).set({ status: "ignored" }).where(eq(resultProposals.id, p.id));
      return { outcome: "stale" as const };
    }
    if (m.status === "review") return { outcome: "queued_for_referee" as const };
    validateScore(m.bestOf, input.scoreA, input.scoreB);
    await tx.update(resultProposals).set({ status: "accepted" }).where(eq(resultProposals.id, p.id));
    const r = await applyOfficialResult(tx, { matchId: m.id, scoreA: input.scoreA, scoreB: input.scoreB, reason: "Callback del proveedor" });
    return { outcome: r.changed ? ("applied" as const) : ("unchanged" as const) };
  });
}

async function ensureSeasonOpen(tx:Tx,tournamentId:number){
  const [t]=await tx.select({season:tournaments.seasonId}).from(tournaments).where(eq(tournaments.id,tournamentId));
  if(t.season){const [s]=await tx.select().from(seasons).where(eq(seasons.id,t.season)).for("share");
    if(s.closedAt) throw new DomainError("SEASON_CLOSED","La temporada está cerrada.");}
}

/** Corrección de un acta firmada por el director. */
export async function correctResult(db: DB, input: { matchId: number; scoreA: number; scoreB: number; actorId: number; reason: string }) {
  return db.transaction(async tx=>{
    const [m]=await tx.select().from(matches).where(eq(matches.id,input.matchId)).for("update");
    if(m?.officialAt && (m.scoreA!==input.scoreA || m.scoreB!==input.scoreB) && input.reason.trim().length<5) throw new DomainError("REASON","Indica el motivo de la corrección.");
    if(m?.status==="review") throw new DomainError("REVIEW","Resuelve la reclamación abierta.");
    return applyOfficialResult(tx,input);
  });
}

/**
 * Hace oficial un resultado. Única puerta para cambiar el estado oficial de un partido.
 * - Mismo resultado ya oficial: no hace nada.
 * - Corrección que cambia el ganador y el cruce siguiente ya empezó: bloquea y devuelve el impacto.
 * - Final: cierra el torneo y concede (o reasigna) los trofeos.
 */
export async function applyOfficialResult(tx: Tx, input: { matchId: number; scoreA: number; scoreB: number; actorId?: number; reason: string }) {
  const [m] = await tx.select().from(matches).where(eq(matches.id, input.matchId)).for("update");
  if (!m) throw new DomainError("NOT_FOUND", "El partido no existe.");
  if(m.stage!=="knockout")await tx.select({id:tournaments.id}).from(tournaments).where(eq(tournaments.id,m.tournamentId)).for("update");
  await ensureSeasonOpen(tx,m.tournamentId);
  if (!m.regAId || !m.regBId) throw new DomainError("INCOMPLETE", "El partido no tiene dos rivales.");
  validateScore(m.bestOf, input.scoreA, input.scoreB);
  const winner = input.scoreA > input.scoreB ? m.regAId : m.regBId;
  const loser = winner === m.regAId ? m.regBId : m.regAId;

  if (m.officialAt && m.scoreA === input.scoreA && m.scoreB === input.scoreB) {
    if (m.status === "review") await tx.update(matches).set({ status: "official", version: m.version + 1 }).where(eq(matches.id,m.id));
    return { changed: false };
  }
  const isCorrection = m.officialAt !== null;
  const winnerChanged = isCorrection && m.winnerRegId !== winner;

  if (winnerChanged && m.nextMatchId) {
    const [n] = await tx.select().from(matches).where(eq(matches.id, m.nextMatchId)).for("update");
    if (n.status === "live" || n.status === "official" || n.status === "review") {
      throw new DomainError("PROPAGATION_BLOCKED",
        "El cruce siguiente ya ha empezado. La corrección necesita decisión del director.",
        { nextMatchId: n.id, nextStatus: n.status });
    }
  }

  await tx.update(resultProposals).set({ status: "superseded" }).where(and(eq(resultProposals.matchId, m.id), eq(resultProposals.status, "pending")));
  const now = new Date();
  await tx.update(matches).set({
    scoreA: input.scoreA, scoreB: input.scoreB, winnerRegId: winner, status: "official",
    ...(winnerChanged && m.stage==="league" ? {roundsA:null,roundsB:null} : {}),
    officialAt: now, version: m.version + 1,
  }).where(eq(matches.id, m.id));
  await tx.insert(resultHistory).values({
    matchId: m.id, scoreA: input.scoreA, scoreB: input.scoreB, winnerRegId: winner, actorId: input.actorId, reason: input.reason,
  });
  await tx.insert(auditLog).values({
    actorId: input.actorId, action: isCorrection ? "result_corrected" : "result_official", entity: "match", entityId: m.id,
    data: { scoreA: input.scoreA, scoreB: input.scoreB, reason: input.reason },
  });
  await tx.insert(outbox).values({
    kind: "match_official", payload: { matchId: m.id, scoreA: input.scoreA, scoreB: input.scoreB },
    dedupeKey: `match:${m.id}:v${m.version + 1}`,
  }).onConflictDoNothing();

  if (m.nextMatchId && (!isCorrection || winnerChanged)) {
    await placeInNext(tx, m.nextMatchId, m.nextSlot as "a" | "b", winner);
  }

  if(m.stage!=="knockout")await syncWeekly(tx,m.tournamentId);
  if (!m.nextMatchId && (m.stage==="knockout"||m.stage==="final") && (!isCorrection || winnerChanged)) {
    await tx.update(tournaments).set({ status: "finished" }).where(eq(tournaments.id, m.tournamentId));
    await awardTournamentTrophies(tx, m.tournamentId, winner, loser, isCorrection);
  }
  return { changed: true, winnerRegId: winner };
}

async function trophyTypeId(tx: Tx, code: string) {
  const [t] = await tx.select().from(trophyTypes).where(eq(trophyTypes.code, code));
  if (!t) throw new DomainError("CONFIG", `Falta el tipo de trofeo ${code}.`);
  return t.id;
}

async function awardTournamentTrophies(tx: Tx, tournamentId: number, winnerReg: number, loserReg: number, isCorrection: boolean) {
  const champion = await trophyTypeId(tx, "open_champion");
  const finalist = await trophyTypeId(tx, "open_finalist");
  if (isCorrection) {
    const revoked = await tx.update(trophies).set({ revokedAt: new Date(), revokeReason: "Resultado de la final corregido" })
      .where(and(eq(trophies.tournamentId, tournamentId), isNull(trophies.revokedAt), inArray(trophies.trophyTypeId, [champion, finalist])))
      .returning();
    for (const t of revoked) {
      await tx.insert(outbox).values({ kind: "trophy_revoked", payload: { trophyId: t.id, playerId: t.playerId }, dedupeKey: `trophy:${t.id}:revoked` }).onConflictDoNothing();
    }
  }
  for (const [regId, typeId] of [[winnerReg, champion], [loserReg, finalist]] as const) {
    const [reg] = await tx.select().from(registrations).where(eq(registrations.id, regId));
    const roster = await tx.select().from(registrationRoster).where(eq(registrationRoster.registrationId, regId));
    if (!roster.length) continue;
    const inserted = await tx.insert(trophies).values(roster.map((r) => ({
      trophyTypeId: typeId, playerId: r.playerId, tournamentId, clubId: reg.clubId,
    }))).onConflictDoNothing().returning();
    for (const t of inserted) {
      await tx.insert(outbox).values({ kind: "trophy_awarded", payload: { trophyId: t.id, playerId: t.playerId }, dedupeKey: `trophy:${t.id}:awarded` }).onConflictDoNothing();
    }
  }
}

// ── Puestos y clasificación ─────────────────────────────────────
export async function tournamentPlacements(db: Exec, tournamentId: number) {
  const ms = await db.select().from(matches).where(eq(matches.tournamentId, tournamentId));
  const regs = ms.some(m=>m.stage!=="knockout") ? await db.select({id:registrations.id}).from(registrations)
    .where(and(eq(registrations.tournamentId,tournamentId),eq(registrations.status,"checked_in"))).orderBy(registrations.seed) : [];
  return placementsForMatches(ms,regs.map(r=>r.id));
}

export function placementsForMatches(ms:(typeof matches.$inferSelect)[], registered:number[]) {
  if (!ms.length) return new Map<number,number>();
  if (ms.some(m=>m.stage!=="knockout")) return weeklyPlaces(ms,registered);
  const rounds = Math.max(...ms.map((m) => m.round));
  const out = new Map<number, number>();
  for (const m of ms) {
    if (!m.officialAt || !m.winnerRegId || !m.regAId || !m.regBId) continue;
    const loser = m.winnerRegId === m.regAId ? m.regBId : m.regAId;
    out.set(loser, 2 ** (rounds - m.round) + 1);
    if (m.round === rounds) out.set(m.winnerRegId, 1);
  }
  return out;
}

function pointsFor(table: Record<string, number>, placement: number) {
  const keys = Object.keys(table).map(Number).sort((a, b) => b - a);
  const k = keys.find((x) => placement >= x);
  return k !== undefined ? table[String(k)] : 0;
}

/** Calcula la clasificación de temporada a partir de los torneos terminados. */
export async function computeStandings(db: Exec, seasonId: number): Promise<StandingRow[]> {
  const ts = await db.select().from(tournaments)
    .where(and(eq(tournaments.seasonId, seasonId), eq(tournaments.status, "finished")))
    .orderBy(asc(tournaments.startsAt));
  const rows = new Map<number, StandingRow>();
  for (const t of ts) {
    const placements = await tournamentPlacements(db, t.id);
    for (const [regId, placement] of placements) {
      const [reg] = await db.select().from(registrations).where(eq(registrations.id, regId));
      const [club] = await db.select().from(clubs).where(eq(clubs.id, reg.clubId));
      const roster = await db.select({ nick: players.nick }).from(registrationRoster)
        .innerJoin(players, eq(players.id, registrationRoster.playerId)).where(and(eq(registrationRoster.registrationId, regId), eq(players.isMinor, false)));
      const pts = pointsFor(t.points, placement);
      const row = rows.get(club.id) ?? { clubId: club.id, clubName: club.name, tag: club.tag, total: 0, position: 0, shared: false, breakdown: [] };
      row.total += pts;
      row.breakdown.push({ tournamentId: t.id, tournamentName: t.name, placement, points: pts, roster: roster.map((r) => r.nick) });
      rows.set(club.id, row);
    }
  }
  // Desempate guardado: mejor puesto en el torneo más reciente
  const latestPlacement = (r: StandingRow) => {
    for (let i = ts.length - 1; i >= 0; i--) {
      const b = r.breakdown.find((x) => x.tournamentId === ts[i].id);
      if (b) return { idx: i, placement: b.placement };
    }
    return { idx: -1, placement: 999 };
  };
  const list = [...rows.values()].sort((a, b) => {
    if (b.total !== a.total) return b.total - a.total;
    const la = latestPlacement(a), lb = latestPlacement(b);
    if (la.idx !== lb.idx) return lb.idx - la.idx;
    if (la.placement !== lb.placement) return la.placement - lb.placement;
    return a.clubName.localeCompare(b.clubName, "es");
  });
  list.forEach((r, i) => {
    const prev = list[i - 1];
    const tiedWithPrev = prev && prev.total === r.total;
    if (tiedWithPrev) {
      const lp = latestPlacement(prev), lr = latestPlacement(r);
      const separated = lp.idx !== lr.idx || lp.placement !== lr.placement;
      if (separated) {
        r.position = i + 1;
        r.tiebreak = "Desempate: mejor puesto en el torneo más reciente";
        prev.tiebreak = r.tiebreak;
      } else {
        r.position = prev.position; r.shared = true; prev.shared = true;
      }
    } else r.position = i + 1;
  });
  return list;
}

/** Publica una nueva versión oficial. El público sigue viendo la anterior hasta este momento. */
export async function publishStandings(db: Exec, seasonId: number, actorId?: number, final = false) {
  return db.transaction(async (tx) => {
    const [season]=await tx.select().from(seasons).where(eq(seasons.id,seasonId)).for("update");
    if (!season || season.closedAt) throw new DomainError("CLOSED","La temporada no está abierta.");
    if(final){
      const ts=await tx.select().from(tournaments).where(eq(tournaments.seasonId,seasonId));
      const pending=await tx.select({id:disputes.id}).from(disputes).innerJoin(matches,eq(matches.id,disputes.matchId)).innerJoin(tournaments,eq(tournaments.id,matches.tournamentId)).where(and(eq(tournaments.seasonId,seasonId),eq(disputes.status,"open"))).limit(1);
      if(!ts.length || ts.some(t=>t.status!=="finished") || pending.length) throw new DomainError("PENDING","Completa todos los torneos y resuelve sus reclamaciones.");
      await tx.update(seasons).set({closedAt:new Date()}).where(eq(seasons.id,seasonId));
    }
    await tx.execute(sql`select pg_advisory_xact_lock(${seasonId})`);
    const data = await computeStandings(tx, seasonId);
    const [last] = await tx.select().from(standingsVersions).where(eq(standingsVersions.seasonId, seasonId))
      .orderBy(desc(standingsVersions.version)).limit(1);
    const [v] = await tx.insert(standingsVersions).values({ seasonId, version: (last?.version ?? 0) + 1, data, publishedById: actorId }).returning();
    await tx.insert(auditLog).values({ actorId, action: "standings_published", entity: "season", entityId: seasonId, data: { version: v.version } });
    return v;
  });
}

/** Al publicar la clasificación final, el club primero recibe el trofeo de temporada. */
export async function awardSeasonChampion(db: DB, seasonId: number, actorId?: number) {
  return db.transaction(async (tx) => {
    const [season] = await tx.select().from(seasons).where(eq(seasons.id, seasonId));
    const [v] = await tx.select().from(standingsVersions).where(eq(standingsVersions.seasonId, seasonId))
      .orderBy(desc(standingsVersions.version)).limit(1);
    if (!season || !v) throw new DomainError("NO_STANDINGS", "No hay clasificación publicada.");
    if (!season.closedAt) throw new DomainError("SEASON_OPEN", "Cierra la temporada antes de conceder el título.");
    const top = v.data.find((r) => r.position === 1 && !r.shared);
    if (!top) throw new DomainError("TIE", "El primer puesto está compartido. Resuélvelo antes de conceder el trofeo.");
    const typeId = await trophyTypeId(tx, "season_champion");
    const lastT = top.breakdown[top.breakdown.length - 1];
    const roster = await tx.select({ playerId: registrationRoster.playerId }).from(registrationRoster)
      .innerJoin(registrations, eq(registrations.id, registrationRoster.registrationId))
      .where(and(eq(registrations.tournamentId, lastT.tournamentId), eq(registrations.clubId, top.clubId)));
    const inserted = await tx.insert(trophies).values(roster.map((r) => ({ trophyTypeId: typeId, playerId: r.playerId, seasonId, clubId: top.clubId })))
      .onConflictDoNothing().returning();
    for (const t of inserted) {
      await tx.insert(outbox).values({ kind: "trophy_awarded", payload: { trophyId: t.id, playerId: t.playerId }, dedupeKey: `trophy:${t.id}:awarded` }).onConflictDoNothing();
    }
    await tx.insert(auditLog).values({ actorId, action: "season_champion", entity: "season", entityId: seasonId });
    return inserted.length;
  });
}
