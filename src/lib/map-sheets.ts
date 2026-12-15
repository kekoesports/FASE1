import {vetoOrder} from "./room-prep";
import { desc, eq, inArray } from "drizzle-orm";
import type { DB } from "@/db";
import {
  auditLog,
  games,
  matches,
  resultHistory,
  tournaments,
} from "@/db/schema";
import { DomainError } from "./competition";
export type PlayedMap = NonNullable<
  typeof resultHistory.$inferSelect.mapSheet
>[number];
type SheetDb = DB | Parameters<Parameters<DB["transaction"]>[0]>[0];
export async function latestSheets(db: SheetDb, ids: number[]) {
  if (!ids.length) return [];
  return db
    .selectDistinctOn([resultHistory.matchId])
    .from(resultHistory)
    .where(inArray(resultHistory.matchId, ids))
    .orderBy(resultHistory.matchId, desc(resultHistory.id));
}
export async function recordMaps(
  db: SheetDb,
  matchId: number,
  historyId: number,
  actorId: number,
  maps: PlayedMap[],
) {
  return db.transaction(async (tx) => {
    const [match] = await tx
      .select({ m: matches, game: games.slug })
      .from(matches)
      .innerJoin(tournaments, eq(tournaments.id, matches.tournamentId))
      .innerJoin(games, eq(games.id, tournaments.gameId))
      .where(eq(matches.id, matchId))
      .for("update", { of: matches });
    if (
      !match ||
      !["counter-strike-2", "valorant"].includes(match.game) ||
      match.m.status !== "official" ||
      !match.m.regAId ||
      !match.m.regBId
    )
      throw new DomainError(
        "INVALID",
        "El cruce necesita un acta oficial de CS2 o VALORANT.",
      );
    const [act] = await tx
      .select()
      .from(resultHistory)
      .where(eq(resultHistory.matchId, matchId))
      .orderBy(desc(resultHistory.id))
      .limit(1);
    if (!act || act.id !== historyId)
      throw new DomainError(
        "STALE",
        "El marcador ha cambiado. Abre de nuevo el acta.",
      );
    for (const map of maps) {
      if (!map.rounds) continue;
      const [a, b] = map.rounds;
      const high = Math.max(a, b), low = Math.min(a, b);
      const regulation = high === 13 && low <= 11;
      const overtime = high >= 16 && (high - 16) % 3 === 0 && low >= high - 4 && low <= high - 2;
      if (match.game !== "counter-strike-2" || map.rounds.length !== 2 ||
          !map.rounds.every(n => Number.isInteger(n) && n >= 0 && n < 1000) ||
          !(regulation || overtime) || (a > b) !== (map.winner === "A"))
        throw new DomainError("ROUNDS", "Revisa las rondas de ambos clubes y el ganador del mapa.");
    }
    const names = maps.map((x) => x.name.trim().toLowerCase());
    const winsA = maps.filter((x) => x.winner === "A").length;
    if (
      !maps.length ||
      maps.length > match.m.bestOf ||
      new Set(names).size !== maps.length ||
      maps.some(
        (x, i) =>
          !x.name.trim() ||
          x.name.length > 40 ||
          !["A", "B", "decider"].includes(x.pick) ||
          !["A", "B"].includes(x.winner) ||
          (x.pick === "decider" && i !== match.m.bestOf - 1),
      ) ||
      winsA !== act.scoreA ||
      maps.length - winsA !== act.scoreB ||
      maps.at(-1)?.winner !== (act.scoreA > act.scoreB ? "A" : "B")
    )
      throw new DomainError(
        "MAPS",
        "Revisa los mapas, sus ganadores y el orden. Deben reproducir el marcador oficial; el desempate corresponde al último mapa posible.",
      );
    await tx
      .update(resultHistory)
      .set({ mapSheet: maps })
      .where(eq(resultHistory.id, act.id));
    await tx
      .insert(auditLog)
      .values({
        actorId,
        entity: "match",
        entityId: matchId,
        action: "map_sheet_saved",
        data: { historyId, maps },
      });
  });
}
export function resultOrigin(reason: string, actorId: number | null) {
  if (actorId !== null) return "Acta arbitral";
  if (reason === "Callback del proveedor") return "Callback del proveedor";
  if (
    reason === "Confirmado por ambos capitanes" ||
    reason === "Confirmado por el rival"
  )
    return "Confirmación de capitanes";
  return "Motor de competición";
}
