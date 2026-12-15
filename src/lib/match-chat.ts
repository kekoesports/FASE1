import { and, desc, eq, isNotNull, sql, lt, ne, or } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import type { DB } from "@/db";
import {
  clubs,clubMembers, users,
  games,
  matches,
  matchMessages,
  players,
  registrations,
  tournaments,
} from "@/db/schema";

type Tx = Parameters<Parameters<DB["transaction"]>[0]>[0];
const sideA = alias(registrations, "chat_reg_a"),
  sideB = alias(registrations, "chat_reg_b");
const teamA = alias(clubs, "chat_team_a"),
  teamB = alias(clubs, "chat_team_b");
export type ChatActor = number | {staffId:number};
export async function playerRooms(
  db: DB | Tx,
  playerId: ChatActor,
  scope: { match?: number; tournament?: number } = {},
) {
  const captain=alias(clubMembers,"room_member");
  const assignedCoach = sql`(${matches.prep}->>'a')::integer = ${sideA.id}
    and (${matches.prep}->>'b')::integer = ${sideB.id}
    and (${matches.prep}->'coaches'->>(case when ${captain.clubId} = ${teamA.id}
      then ${sideA.id} else ${sideB.id} end)::text)::integer = ${captain.playerId}`;
  const own=sql<number|null>`case when ${captain.clubId}=${teamA.id} then ${sideA.id} when ${captain.clubId}=${teamB.id} then ${sideB.id} end`;
  const delegated = typeof playerId === "number" ? sql`exists(select 1 from tournament_referees rf
    join creator_profiles cp on cp.user_id=rf.user_id and cp.status='approved'
    join players rp on rp.user_id=rf.user_id where rf.tournament_id=${tournaments.id} and rp.id=${playerId})` : undefined;
  return db
    .select({
      id: matches.id,
      regA: sideA.id,
      regB: sideB.id,
      ownReg: own,
      clubA: teamA.id,
      clubB: teamB.id,
      a: teamA.name,
      b: teamB.name,
      tagA: teamA.tag,
      tagB: teamB.tag,
      status: matches.status,
      tournament: tournaments.name,
      slug: tournaments.slug,
      game: games.slug,gameId:games.id,
      round: matches.round,
    })
    .from(matches)
    .innerJoin(tournaments, eq(tournaments.id, matches.tournamentId))
    .innerJoin(games, eq(games.id, tournaments.gameId))
    .innerJoin(sideA, eq(sideA.id, matches.regAId))
    .innerJoin(teamA, eq(teamA.id, sideA.clubId))
    .innerJoin(sideB, eq(sideB.id, matches.regBId))
    .innerJoin(teamB, eq(teamB.id, sideB.clubId))
    .leftJoin(captain,and(typeof playerId==="number"?eq(captain.playerId,playerId):sql`false`,
      eq(captain.gameId,games.id),sql`${captain.leftAt} is null`,
      or(and(eq(captain.clubId,teamA.id),eq(teamA.admission,"approved")),
         and(eq(captain.clubId,teamB.id),eq(teamB.admission,"approved"))),
      or(eq(captain.role,"captain"),assignedCoach,sql`exists(select 1 from registration_roster rr
        where rr.player_id=${captain.playerId} and rr.registration_id=(case when ${captain.clubId}=${teamA.id} then ${sideA.id} else ${sideB.id} end))`)))
    .where(
      and(
        typeof playerId === "number" ? or(isNotNull(captain.id),delegated) :
          sql`exists(select 1 from ${users} where ${users.id}=${playerId.staffId} and ${users.role} in ('admin','staff'))`,
        eq(games.visible, true),
        ne(tournaments.status, "draft"),
        eq(sideA.status, "checked_in"),
        eq(sideB.status, "checked_in"),
        scope.match !== undefined ? eq(matches.id, scope.match) : undefined,
        scope.tournament !== undefined
          ? eq(tournaments.id, scope.tournament)
          : undefined,
      ),
    )
    .orderBy(desc(matches.id));
}
export type Room = Awaited<ReturnType<typeof playerRooms>>[number];
export function roomKey(room: Room) {
  return room.id + "-" + room.regA + "-" + room.regB;
}
export type ChatMessage = {
  id: number;
  nick: string;
  team: string;
  body: string;
  at: string;
};
export async function readRoom(
  db: DB,
  playerId: ChatActor,
  match: number,
  before?: number,
) {
  return db.transaction(async (tx) => {
    await tx
      .select({ id: matches.id })
      .from(matches)
      .where(eq(matches.id, match))
      .for("share");
    const [room] = await playerRooms(tx, playerId, { match });
    if (!room) return null;
    const rows = await tx
      .select({
        id: matchMessages.id,
        portrait: sql<string|null>`case when ${players.avatarConsent} and not ${players.isMinor} then ${players.portrait} end`,
        nick: sql<string>`coalesce(${players.nick}, 'Árbitro')`,
        team: sql<string>`coalesce(${clubs.tag}, 'Organización')`,
        body: matchMessages.body,
        at: matchMessages.createdAt,
      })
      .from(matchMessages)
      .leftJoin(players, eq(players.id, matchMessages.authorId))
      .leftJoin(clubs, eq(clubs.id, matchMessages.clubId))
      .where(
        and(
          eq(matchMessages.matchId, match),
          eq(matchMessages.regAId, room.regA),
          eq(matchMessages.regBId, room.regB),
          before ? lt(matchMessages.id, before) : undefined,
        ),
      )
      .orderBy(desc(matchMessages.id))
      .limit(51);
    return {
      room,
      hasOlder: rows.length > 50,
      messages: rows
        .slice(0, 50)
        .reverse()
        .map((x) => ({ ...x, at: x.at.toISOString() })),
    };
  });
}
export async function sendToRoom(
  db: DB,
  playerId: ChatActor,
  match: number,
  key: string,
  requestId: string,
  raw: string,
) {
  const body = raw.trim();
  if (
    !body ||
    body.length > 800 ||
    !/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(requestId)
  )
    return "Revisa el mensaje (entre 1 y 800 caracteres).";
  return db.transaction(async (tx) => {
    await tx
      .select({ id: matches.id })
      .from(matches)
      .where(eq(matches.id, match))
      .for("update");
    const [room] = await playerRooms(tx, playerId, { match });
    if (!room || roomKey(room) !== key)
      return "Esta sala ya no está disponible.";
    const [previous] = await tx
      .select({ id: matchMessages.id })
      .from(matchMessages)
      .where(
        and(
          eq(matchMessages.matchId, match),
          typeof playerId === "number" ? eq(matchMessages.authorId, playerId) : eq(matchMessages.staffId, playerId.staffId),
          eq(matchMessages.requestId, requestId),
        ),
      );
    if (previous) return null;
    if (room.status === "official")
      return "El partido ha terminado. La conversación es de solo lectura.";
    const [last] = await tx
      .select({ at: matchMessages.createdAt })
      .from(matchMessages)
      .where(
        and(
          eq(matchMessages.matchId, match),
          typeof playerId === "number" ? eq(matchMessages.authorId, playerId) : eq(matchMessages.staffId, playerId.staffId),
        ),
      )
      .orderBy(desc(matchMessages.id))
      .limit(1);
    if (last && Date.now() - last.at.getTime() < 1200)
      return "Espera un momento antes de enviar otro mensaje.";
    await tx
      .insert(matchMessages)
      .values({
        matchId: match,
        regAId: room.regA,
        regBId: room.regB,
        authorId: typeof playerId === "number" ? playerId : null,
        staffId: typeof playerId === "number" ? null : playerId.staffId,
        clubId: room.ownReg === null ? null : room.ownReg === room.regA ? room.clubA : room.clubB,
        requestId,
        body,
      });
    return null;
  });
}
