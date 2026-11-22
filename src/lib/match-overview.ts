import { cache } from "react";
import { and, eq, max, ne } from "drizzle-orm";
import { getDb } from "@/db";
import { games, matches, tournaments } from "@/db/schema";
import { matchesWithClubs } from "./queries";
import { stageNames } from "./weekly";

import { knockoutRound } from "./format";

export const matchOverview = cache(async (id: number) => {
  const [row] = await matchesWithClubs(
    and(eq(matches.id, id), ne(tournaments.status, "draft")),
  );
  if (!row) return null;
  const db = getDb();
  const [[game], [rounds]] = await Promise.all([
    db
      .select()
      .from(games)
      .where(and(eq(games.id, row.t.gameId), eq(games.visible, true))),
    db
      .select({ last: max(matches.round) })
      .from(matches)
      .where(eq(matches.tournamentId, row.t.id)),
  ]);
  if (!game) return null;
  const phase =
    row.t.format === "single"
      ? knockoutRound(row.m.round, rounds.last ?? row.m.round)
      : (stageNames[row.m.stage] ?? `Semana ${row.m.round}`);
  return { ...row, game, phase, base: `/${game.slug}/torneos/${row.t.slug}` };
});
export type MatchOverview = NonNullable<
  Awaited<ReturnType<typeof matchOverview>>
>;
