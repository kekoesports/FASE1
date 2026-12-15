import { asc, desc, eq, inArray, sql } from "drizzle-orm";
import { createHash } from "node:crypto";
import type { DB } from "@/db";
import {
  clubs,
  players,
  registrations,
  registrationRoster,
  matches,
  resultHistory,
  tournaments,
  games,
  auditLog,
  type PlayerLine,
} from "@/db/schema";
import { DomainError } from "./competition";
type Tx = Parameters<Parameters<DB["transaction"]>[0]>[0];
type Executor = DB | Tx;
export function sheetTag(lines: PlayerLine[] | null) {
  return createHash("sha256")
    .update(JSON.stringify(lines ?? []))
    .digest("hex");
}
export async function sheetRoster(db: Executor, regA: number, regB: number) {
  return db
    .select({
      id: players.id,
      nick: players.nick,
      club: clubs.name,
      registration: registrations.id,
      role: registrationRoster.role,
    })
    .from(registrationRoster)
    .innerJoin(players, eq(players.id, registrationRoster.playerId))
    .innerJoin(
      registrations,
      eq(registrations.id, registrationRoster.registrationId),
    )
    .innerJoin(clubs, eq(clubs.id, registrations.clubId))
    .where(inArray(registrations.id, [regA, regB]))
    .orderBy(asc(registrations.id), asc(players.nick));
}
export async function savePlayerLines(
  db: Executor,
  matchId: number,
  version: number,
  previous: string,
  lines: PlayerLine[],
  actorId: number,
) {
  return db.transaction(async (tx) => {
    const [m] = await tx
      .select()
      .from(matches)
      .where(eq(matches.id, matchId))
      .for("update");
    if (!m?.regAId || !m.regBId || m.status !== "official")
      throw new DomainError(
        "MATCH",
        "Hace falta una serie oficial entre dos clubes.",
      );
    const [h] = await tx
      .select()
      .from(resultHistory)
      .where(eq(resultHistory.matchId, m.id))
      .orderBy(desc(resultHistory.id))
      .limit(1);
    if (!h || h.id !== version || previous !== sheetTag(h.playerSheet))
      throw new DomainError(
        "STALE",
        "El acta ha cambiado. Recarga antes de volver a editar.",
      );
    const roster = await sheetRoster(tx, m.regAId, m.regBId),
      ids = new Set(lines.map((x) => x.playerId));
    if (
      !lines.length ||
      ids.size !== lines.length ||
      ![m.regAId, m.regBId].every((reg) =>
        roster.some((p) => p.registration === reg && ids.has(p.id)),
      ) ||
      lines.some(
        (l) =>
          !roster.some((p) => p.id === l.playerId && (!m.prep?.lineups?.[p.registration] || m.prep.lineups[p.registration].includes(p.id))) ||
          [l.kills, l.deaths, l.assists].some(
            (x) => !Number.isInteger(x) || x < 0 || x > 999,
          ),
      )
    )
      throw new DomainError(
        "LINES",
        "Introduce bajas, muertes y asistencias completas para los jugadores de ambos equipos que participaron.",
      );
    await tx
      .update(resultHistory)
      .set({ playerSheet: lines })
      .where(eq(resultHistory.id, h.id));
    await tx.insert(auditLog).values({
      entity: "match",
      entityId: m.id,
      actorId,
      action: "player_sheet_saved",
      data: { version, lines },
    });
  });
}
export async function gamePlayerTotals(
  db: DB,
  gameId: number,
  tournamentId?: number,
) {
  const totals = sql`(
 with current_sheets as (
 select distinct on (h.match_id) h.match_id,h.player_sheet from ${resultHistory} h
 join ${matches} m on m.id=h.match_id join ${tournaments} t on t.id=m.tournament_id join ${games} g on g.id=t.game_id
 where g.id=${gameId} ${tournamentId === undefined ? sql`` : sql`and t.id = ${tournamentId}`} and g.visible and t.status<>'draft' and m.status='official' and m.reg_a_id is not null and m.reg_b_id is not null order by h.match_id,h.id desc)
 select p.nick,count(*)::int as series,sum(line.kills)::int as kills,sum(line.deaths)::int as deaths,sum(line.assists)::int as assists
 from current_sheets h cross join lateral jsonb_to_recordset(h.player_sheet) as line("playerId" int,kills int,deaths int,assists int)
 join ${players} p on p.id=line."playerId" where not p.is_minor
 group by p.id,p.nick order by kills desc, assists desc,p.nick) totals`;
  return db
    .select({
      nick: sql<string>`totals.nick`,
      series: sql<number>`totals.series`,
      kills: sql<number>`totals.kills`,
      deaths: sql<number>`totals.deaths`,
      assists: sql<number>`totals.assists`,
    })
    .from(totals)
    .orderBy(sql`totals.kills desc, totals.assists desc, totals.nick`);
}
export async function latestPlayerPerformance(db: DB, playerId: number) {
  const [row] = await db.select({
    id: matches.id, edition: tournaments.name,
    kills: sql<number>`line.kills`, deaths: sql<number>`line.deaths`, assists: sql<number>`line.assists`,
  }).from(matches)
    .innerJoin(tournaments, eq(tournaments.id, matches.tournamentId))
    .innerJoin(games, eq(games.id, tournaments.gameId))
    .innerJoin(sql`lateral (select player_sheet from ${resultHistory} where match_id = ${matches.id} order by id desc limit 1) sheet`, sql`true`)
    .innerJoin(sql`lateral jsonb_to_recordset(sheet.player_sheet) as line("playerId" int, kills int, deaths int, assists int)`, sql`line."playerId" = ${playerId}`)
    .where(sql`${games.visible} and ${tournaments.status} <> 'draft' and ${matches.status} = 'official'`)
    .orderBy(desc(matches.officialAt), desc(matches.id)).limit(1);
  return row;
}
