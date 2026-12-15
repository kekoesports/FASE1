import { randomUUID } from "node:crypto";
/**
 * Entrega de eventos pendientes (patrón outbox).
 * El adaptador de esta entrega «envía» escribiendo en la bandeja del jugador.
 * La entrega es idempotente por dedupe_key: si el worker se cae entre el envío
 * y la marca de enviado, el reintento no duplica el aviso.
 */
import { and, eq, inArray, isNull, lt, or, sql } from "drizzle-orm";
import type { DB } from "@/db";
import { clubMembers, matches, registrationRoster, registrations, outbox, notifications, trophies, trophyTypes, tournaments, seasons } from "@/db/schema";

export async function notifyMatchStart(tx:Parameters<Parameters<DB["transaction"]>[0]>[0],m:typeof matches.$inferSelect) {
  if(!m.regAId || !m.regBId)return;
  const regs=[m.regAId,m.regBId];
  const assigned=(m.prep?.a===m.regAId && m.prep?.b===m.regBId)?Object.values(m.prep.coaches??{}).filter((v):v is number=>v!=null):[];
  const rows=await tx.selectDistinct({player:clubMembers.playerId,name:tournaments.name}).from(registrations)
    .innerJoin(tournaments,eq(tournaments.id,registrations.tournamentId))
    .innerJoin(clubMembers,and(eq(clubMembers.clubId,registrations.clubId),eq(clubMembers.gameId,tournaments.gameId),isNull(clubMembers.leftAt)))
    .where(and(inArray(registrations.id,regs),or(eq(clubMembers.role,"captain"),assigned.length?inArray(clubMembers.playerId,assigned):undefined,
      inArray(clubMembers.playerId,tx.select({id:registrationRoster.playerId}).from(registrationRoster).where(eq(registrationRoster.registrationId,registrations.id))))));
  if(rows.length)await tx.insert(notifications).values(rows.map(r=>({playerId:r.player,kind:"match_started",title:"Partido en juego · "+r.name,
    body:"Tu encuentro de la ronda "+m.round+" ha comenzado. Entra en la sala del partido.",dedupeKey:"inicio:"+m.id+":"+m.regAId+":"+m.regBId+":"+r.player}))).onConflictDoNothing();
}

export async function deliver(db: DB, ev: typeof outbox.$inferSelect) {
  if(ev.kind==="password_reset"){
    const {deliverReset}=await import("./recovery");
    await deliverReset(db,(ev.payload as {id:string}).id);
    return;
  }
  if(ev.kind==="checkin_closed_early"){
    const {playerId,title,body}=ev.payload as {playerId:number;title:string;body:string};
    await db.insert(notifications).values({playerId,title,body,kind:ev.kind,dedupeKey:ev.dedupeKey}).onConflictDoNothing();
    return;
  }
  if (ev.kind === "trophy_awarded" || ev.kind === "trophy_revoked") {
    const { trophyId, playerId } = ev.payload as { trophyId: number; playerId: number };
    const [t] = await db.select({ name: trophyTypes.name, tName: tournaments.name, sName: seasons.name })
      .from(trophies).innerJoin(trophyTypes, eq(trophyTypes.id, trophies.trophyTypeId))
      .leftJoin(tournaments, eq(tournaments.id, trophies.tournamentId))
      .leftJoin(seasons, eq(seasons.id, trophies.seasonId))
      .where(eq(trophies.id, trophyId));
    const where = t?.tName ?? t?.sName ?? "";
    await db.insert(notifications).values({
      playerId,
      kind: ev.kind,
      title: ev.kind === "trophy_awarded" ? `Nuevo trofeo: ${t?.name}` : `Trofeo retirado: ${t?.name}`,
      body: ev.kind === "trophy_awarded" ? `Ya está en tu vitrina. ${where}.` : `Se ha corregido el resultado de ${where}.`,
      dedupeKey: ev.dedupeKey,
    }).onConflictDoNothing();
  }
  // match_official y otros: el adaptador de pruebas solo los registra
}

export async function dispatchOutbox(db: DB, opts: { limit?: number; crashAfterDeliver?: boolean } = {}) {
  let sent = 0;
  // Reserve one at a time so a slow provider cannot consume the next event's lease.
  for (let i = 0; i < (opts.limit ?? 50); i++) {
    const token = randomUUID();
    const ev = await db.transaction(async tx => {
      const [row] = await tx.select({id: outbox.id}).from(outbox)
        .where(and(isNull(outbox.sentAt), lt(outbox.attempts, 10), sql`${outbox.availableAt} <= now()`))
        .orderBy(outbox.availableAt, outbox.id).limit(1).for("update", {skipLocked: true});
      if (!row) return;
      const [event] = await tx.update(outbox).set({
        leaseToken: token, availableAt: sql`now() + interval '60 seconds'`
      }).where(eq(outbox.id, row.id)).returning();
      return event;
    });
    if (!ev) break;
    const owned = and(eq(outbox.id, ev.id), eq(outbox.leaseToken, token));
    try {
      await deliver(db, ev);
      if (opts.crashAfterDeliver) throw new Error("SIMULATED_CRASH");
      const done = await db.update(outbox).set({
        sentAt: sql`now()`, attempts: ev.attempts + 1, lastError: null, leaseToken: null
      }).where(owned).returning({id:outbox.id});
      sent += done.length;
    } catch (e) {
      if ((e as Error).message === "SIMULATED_CRASH") throw e;
      const seconds = Math.min(300, 5 * 2 ** ev.attempts);
      await db.update(outbox).set({
        attempts: ev.attempts + 1, lastError: "Entrega fallida", leaseToken: null,
        availableAt: sql`now() + ${seconds} * interval '1 second'`
      }).where(owned);
    }
  }
  return sent;
}
