import {championsLayout} from "./champions-format";
import { championsDraw, championsTable, orderedSeeds } from "./champions";
import { and, asc, eq } from "drizzle-orm";
import type { DB } from "@/db";
import {
  games,
  matches,
  registrations,
  resultProposals,
  tournaments,
} from "@/db/schema";
import { DomainError } from "./competition";
type Tx = Parameters<Parameters<DB["transaction"]>[0]>[0];
type Match = typeof matches.$inferSelect;
export const week = 7 * 86400000;
export const formatNames: Record<string, string> = {
  champions: "Champions · Liga y repesca",
  single: "Eliminación directa",
  gsl: "Grupo GSL + final",
  groups: "Liga de grupos + final",
};
export const stageNames: Record<string, string> = {
  last16:"Octavos de final", league:"Fase liga", playin:"Repesca", quarter:"Cuartos", semi:"Semifinal",
  opening: "Apertura",
  upper: "Ganadores",
  lower: "Supervivencia",
  decider: "Clasificatorio",
  group: "Liga",
  final: "Final",
};
export async function generateWeekly(
  tx: Tx,
  t: typeof tournaments.$inferSelect,
  seeds: number[],
) {
  if(t.format==="champions" && seeds.length!==t.slots) throw new DomainError("CAPACITY",`Champions necesita ${t.slots} clubes con check-in.`);
  if (t.format!=="champions" && seeds.length !== 4)
    throw new DomainError(
      "FOUR",
      "Este formato necesita cuatro clubes con check-in.",
    );
  const [a, b, c, d] = seeds;
  const rows: [number, number, string, number | null, number | null][] =
    t.format === "champions" ? championsDraw(seeds,t.id) : t.format === "gsl"
      ? [
          [1, 0, "opening", a, d],
          [1, 1, "opening", b, c],
          [2, 0, "upper", null, null],
          [2, 1, "lower", null, null],
          [3, 0, "decider", null, null],
        ]
      : [
          [1, 0, "group", a, d],
          [1, 1, "group", b, c],
          [2, 0, "group", a, c],
          [2, 1, "group", d, b],
          [3, 0, "group", a, b],
          [3, 1, "group", c, d],
        ];
  if(t.format!=="champions") rows.push([4, 0, "final", null, null]);
  await tx
    .insert(matches)
    .values(
      rows.map(([round, position, stage, regAId, regBId]) => ({
        tournamentId: t.id,
        round,
        position,
        stage,
        regAId,
        regBId,
        bestOf: stage==="league"?1:t.bestOf,
        status:
          regAId && regBId ? ("scheduled" as const) : ("pending" as const),
        scheduledAt: new Date(+t.startsAt + (round - 1) * week),
        heldForBroadcast: stage === "final" && t.broadcastFinal,
      })),
    );
  await tx
    .update(tournaments)
    .set({ status: "live" })
    .where(eq(tournaments.id, t.id));
  return { rounds: rows.at(-1)![0], size: seeds.length };
}
export function leagueTable(rows: Match[], seeds: number[]) {
  const table = seeds.map((reg, seed) => ({
    reg,
    seed,
    wins: 0,
    losses: 0,
    diff: 0,
  }));
  for (const m of rows.filter((m) => m.stage === "group" && m.officialAt))
    for (const team of table) {
      if (team.reg !== m.regAId && team.reg !== m.regBId) continue;
      if (team.reg === m.winnerRegId) team.wins++;
      else team.losses++;
      team.diff +=
        ((m.scoreA ?? 0) - (m.scoreB ?? 0)) * (team.reg === m.regAId ? 1 : -1);
    }
  return table.sort(
    (a, b) => b.wins - a.wins || b.diff - a.diff || a.seed - b.seed,
  );
}
const win = (m: Match) => (m.officialAt ? m.winnerRegId : null);
const loss = (m: Match) =>
  win(m) ? (m.winnerRegId === m.regAId ? m.regBId : m.regAId) : null;
export async function syncWeekly(tx: Tx, tournamentId: number) {
  const [edition] = await tx
    .select()
    .from(tournaments)
    .where(eq(tournaments.id, tournamentId));
  const rows = await tx
    .select()
    .from(matches)
    .where(eq(matches.tournamentId, tournamentId))
    .orderBy(asc(matches.round), asc(matches.position));
  async function place(m: Match, a: number | null, b: number | null) {
    if (m.regAId === a && m.regBId === b) return;
    if (m.status === "live" || m.status === "review" || m.officialAt)
      throw new DomainError(
        "PROPAGATION_BLOCKED",
        "Un partido dependiente ya ha comenzado.",
      );
    const [proposal] = await tx
      .select({ id: resultProposals.id })
      .from(resultProposals)
      .where(
        and(
          eq(resultProposals.matchId, m.id),
          eq(resultProposals.status, "pending"),
        ),
      )
      .limit(1);
    if (proposal)
      throw new DomainError(
        "PROPAGATION_BLOCKED",
        "Ya existe una propuesta de marcador para ese cruce.",
      );
    await tx
      .update(matches)
      .set({
        regAId: a,
        regBId: b,
        prep: null,
        scheduledAt: new Date(+edition.startsAt + (m.round - 1) * week),
        status: a && b ? "scheduled" : "pending",
        version: m.version + 1,
      })
      .where(eq(matches.id, m.id));
  }
  if (edition.format==="champions") {
    const regs=await tx.select().from(registrations).where(and(eq(registrations.tournamentId,tournamentId),eq(registrations.status,"checked_in")));
    const league=rows.filter(m=>m.stage==="league");
    const [game]=await tx.select({slug:games.slug}).from(games).where(eq(games.id,edition.gameId));
    const requiresRounds=game.slug==="counter-strike-2";
    const {direct,qualified,weeks,leagueMatches}=championsLayout(edition.slots);
    const ranked=league.length===leagueMatches && league.every(m=>m.officialAt && (!requiresRounds || (m.roundsA!==null && m.roundsB!==null)))
      ? championsTable(league,orderedSeeds(regs)).map(team=>team.reg) : [];
    const round=(n:number)=>rows.filter(m=>m.round===n);
    const playin=round(5);
    for(const [i,m] of playin.entries()) await place(m,ranked[direct+i]??null,ranked[qualified-1-i]??null);
    const order=direct===4?[0,3,1,2]:[0,7,3,4,1,6,2,5];
    for(const [i,seed] of order.entries()) await place(round(6)[i],ranked[seed]??null,win(playin[direct-1-seed]));
    for(let n=7;n<=weeks;n++){
      const previous=round(n-1);
      for(const [i,m] of round(n).entries()) await place(m,win(previous[2*i]),win(previous[2*i+1]));
    }
    return;
  }
  if (rows[0].stage === "opening") {
    const [a, b, upper, lower, decider, final] = rows;
    await place(upper, win(a), win(b));
    await place(lower, loss(a), loss(b));
    await place(decider, loss(upper), win(lower));
    await place(final, win(upper), win(decider));
  } else if (
    rows.filter((m) => m.stage === "group").every((m) => m.officialAt)
  ) {
    const seeds = await tx
      .select()
      .from(registrations)
      .where(
        and(
          eq(registrations.tournamentId, tournamentId),
          eq(registrations.status, "checked_in"),
        ),
      )
      .orderBy(registrations.seed);
    const [a, b] = leagueTable(
      rows,
      seeds.map((r) => r.id),
    );
    await place(rows.at(-1)!, a.reg, b.reg);
  }
}
export function weeklyPlaces(rows: Match[], seeds: number[]) {
  const out = new Map<number, number>();
  const final = rows.find((m) => m.stage === "final");
  if (!final?.officialAt) return out;
  if(rows.some(m=>m.stage==="league")){
    const {qualified,direct}=championsLayout(seeds.length);
    championsTable(rows,seeds).slice(qualified).forEach((team,i)=>out.set(team.reg,qualified+1+i));
    for(const m of rows){const pos=({playin:direct*2+1,last16:9,quarter:5,semi:3} as Record<string,number>)[m.stage];
      if(pos && loss(m))out.set(loss(m)!,pos);}
  } else if (rows.some((m) => m.stage === "group"))
    leagueTable(rows, seeds).forEach((t, i) => out.set(t.reg, i + 1));
  else
    for (const [stage, pos] of [
      ["lower", 4],
      ["decider", 3],
    ] as const) {
      const id = loss(rows.find((m) => m.stage === stage)!);
      if (id) out.set(id, pos);
    }
  out.set(win(final)!, 1);
  out.set(loss(final)!, 2);
  return out;
}
