import {auditLog,players,clubs,serverRooms,notifications} from "@/db/schema";
import { and, eq, isNull } from "drizzle-orm";
import type { DB } from "@/db";
import {
  clubMembers,
  games,
  matches,
  registrationRoster,
  registrations,
  tournaments,
  type MatchPrep,
} from "@/db/schema";
import { DomainError } from "./competition";
import { week } from "./weekly";
// Pool de la edición FASE1. Se congela en el primer veto.
export const editionPool = [
  "Ancient",
  "Anubis",
  "Dust II",
  "Inferno",
  "Mirage",
  "Nuke",
  "Overpass",
];
export function vetoSteps(bo: number) {
  return bo === 1
    ? ["ban", "ban", "ban", "ban", "ban", "ban"]
    : bo === 3
      ? ["ban", "ban", "pick", "pick", "ban", "ban"]
      : ["ban", "ban", "pick", "pick", "pick", "pick"];
}
export function matchDays(start: Date, round: number) {
  const end = +start + (round - 1) * week;
  return Array.from({ length: 7 }, (_, i) => end - (6 - i) * 86400000);
}
export function validPrep(m: typeof matches.$inferSelect): MatchPrep | null {
  return m.prep?.a === m.regAId && m.prep?.b === m.regBId ? m.prep : null;
}
export function confirmed(m: typeof matches.$inferSelect) {
  const p = validPrep(m);
  return !!p && [p.a, p.b].every((r) => p.lineups?.[r]?.length === 5);
}
export function vetoOrder(m: typeof matches.$inferSelect) {
  const p = validPrep(m);
  if (!p?.pool || p.veto?.length !== vetoSteps(m.bestOf).length) return [];
  const last = p.pool.find((name) => !p.veto!.some((v) => v.map === name));
  return [
    ...p.veto
      .filter((v) => v.action === "pick")
      .map((v) => ({ name: v.map, pick: v.reg === p.a ? "A" : "B" })),
    { name: last!, pick: "decider" },
  ];
}
export async function prepareMatch(
  db: DB | Parameters<Parameters<DB["transaction"]>[0]>[0],
  player: number,
  input: {
    id: number;
    version: number;
    reg: number;
    op: string;
    values: string[];
    coach?: number | null;
  },
  now = Date.now(),
) {
  return db.transaction(async (tx) => {
    const [m] = await tx
      .select()
      .from(matches)
      .where(eq(matches.id, input.id))
      .for("update");
    if (
      !m?.regAId ||
      !m.regBId ||
      m.status !== "scheduled" ||
      m.version !== input.version
    )
      throw new DomainError(
        "STALE",
        "El cruce ha cambiado. Revisa el estado actual.",
      );
    const { reg, op, values } = input,
      other = reg === m.regAId ? m.regBId : m.regAId;
    const [t] = await tx
      .select()
      .from(tournaments)
      .where(eq(tournaments.id, m.tournamentId));
    const [captain] = await tx
      .select({ id: clubMembers.id, club: clubMembers.clubId })
      .from(registrations).innerJoin(clubs,and(eq(clubs.id,registrations.clubId),eq(clubs.admission,"approved")))
      .innerJoin(clubMembers, eq(clubMembers.clubId, registrations.clubId))
      .where(
        and(
          eq(registrations.id, reg),
          eq(clubMembers.playerId, player),
          eq(clubMembers.gameId, t.gameId),
          eq(clubMembers.role, "captain"),
          isNull(clubMembers.leftAt),
        ),
      ).for("share");
    if (![m.regAId, m.regBId].includes(reg) || !captain)
      throw new DomainError(
        "ACCESS",
        "Solo la capitanía activa de este equipo y juego puede decidir.",
      );
    if((await tx.select({id:serverRooms.matchId}).from(serverRooms).where(eq(serverRooms.matchId,m.id))).length)throw new DomainError("LOCKED","El servidor ya tiene la convocatoria confirmada.");
    const prep = validPrep(m) ?? { a: m.regAId, b: m.regBId };
    let scheduledAt = m.scheduledAt;
    if (op === "lineup") {
      const ids = values.map(Number),
        roster = await tx
          .select({playerId:registrationRoster.playerId})
          .from(registrationRoster)
          .innerJoin(clubMembers,and(eq(clubMembers.playerId,registrationRoster.playerId),
            eq(clubMembers.clubId,captain.club),eq(clubMembers.gameId,t.gameId),isNull(clubMembers.leftAt)))
          .where(eq(registrationRoster.registrationId, reg)).for("share");
      if (
        ids.length !== 5 ||
        new Set(ids).size !== 5 ||
        !ids.every((id) => roster.some((p) => p.playerId === id))
      )
        throw new DomainError(
          "FIVE",
          "Selecciona cinco jugadores de la convocatoria.",
        );
      const coach = input.coach === undefined ? prep.coaches?.[reg] : input.coach;
      if (coach != null) {
        if (!Number.isSafeInteger(coach) || ids.includes(coach))
          throw new DomainError("COACH", "El coach debe ser distinto de los cinco titulares.");
        const [eligible] = await tx.select({ id: clubMembers.id })
          .from(registrations).innerJoin(clubMembers, eq(clubMembers.clubId, registrations.clubId))
          .where(and(eq(registrations.id, reg), eq(clubMembers.gameId, t.gameId),
            eq(clubMembers.playerId, coach), isNull(clubMembers.leftAt))).for("share");
        const [rival] = await tx.select({ id: registrationRoster.playerId }).from(registrationRoster)
          .where(and(eq(registrationRoster.registrationId, other), eq(registrationRoster.playerId, coach)));
        if (!eligible || rival)
          throw new DomainError("COACH", "Selecciona un miembro activo de tu club para este juego.");
      }
      if ((prep.coaches?.[reg] ?? null) !== (coach ?? null)) {
        const [actor]=await tx.select({id:players.userId}).from(players).where(eq(players.id,player));
        await tx.insert(auditLog).values({actorId:actor?.id,entity:"match",entityId:m.id,action:"match_coach_changed",
          data:{registration:reg,previous:prep.coaches?.[reg] ?? null,coach:coach ?? null}});
      }
      prep.coaches = { ...prep.coaches, [reg]: coach ?? null };
      prep.lineups = { ...prep.lineups, [reg]: ids };
    } else if (op === "days") {
      const options = matchDays(t.startsAt, m.round),
        chosen = [...new Set(values.map(Number))].sort((a, b) => a - b);
      if (
        t.format === "single" ||
        prep.agreed ||
        now < options[6] - week ||
        !chosen.length ||
        !chosen.every((d) => options.includes(d) && d > now)
      )
        throw new DomainError(
          "WINDOW",
          "Selecciona una fecha futura durante la semana de negociación.",
        );
      prep.offers = { ...prep.offers, [reg]: chosen };
      const agreed = chosen.find((d) => prep.offers?.[other]?.includes(d));
      if (agreed) {
        prep.agreed = agreed;
        scheduledAt = new Date(agreed);
      }
    } else if (op === "veto") {
      const [g] = await tx.select().from(games).where(eq(games.id, t.gameId));
      const log = prep.veto ?? [],
        pool = prep.pool ?? editionPool,
        step = vetoSteps(m.bestOf)[log.length];
      if (
        g.slug !== "counter-strike-2" ||
        !step ||
        reg !== (log.length % 2 === 0 ? prep.a : prep.b) ||
        !pool.includes(values[0]) ||
        log.some((v) => v.map === values[0])
      )
        throw new DomainError(
          "TURN",
          "Revisa el turno y los mapas disponibles.",
        );
      prep.pool = pool;
      prep.veto = [
        ...log,
        { map: values[0], action: step as "pick" | "ban", reg },
      ];
      if(prep.veto.length<vetoSteps(m.bestOf).length){
        const nextCaptains=await tx.select({player:clubMembers.playerId}).from(registrations).innerJoin(clubMembers,eq(clubMembers.clubId,registrations.clubId)).where(and(eq(registrations.id,other),eq(clubMembers.gameId,t.gameId),eq(clubMembers.role,"captain"),isNull(clubMembers.leftAt)));
        if(nextCaptains.length)await tx.insert(notifications).values(nextCaptains.map(c=>({playerId:c.player,kind:"veto_turn",title:"Tu turno de veto · "+t.name,body:"El rival ha "+(step==="pick"?"elegido ":"vetado ")+values[0]+". Abre la sala del encuentro #"+m.id+".",dedupeKey:"veto:"+m.id+":"+m.version+":"+c.player}))).onConflictDoNothing();
      }
    } else throw new DomainError("INPUT", "Acción de sala desconocida.");
    await tx
      .update(matches)
      .set({ prep, scheduledAt, version: m.version + 1 })
      .where(eq(matches.id, m.id));
  });
}
