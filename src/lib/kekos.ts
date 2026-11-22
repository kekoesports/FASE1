import { and, eq, isNull, sql } from "drizzle-orm";
import type { DB } from "@/db";
import {
  clubs,
  players,
  users,
  clubMembers,
  matches,
  tournaments,
  registrations,
  registrationRoster,
  redemptions,
  rewards,
  dailyVisits,
} from "@/db/schema";
type Tx = Parameters<Parameters<DB["transaction"]>[0]>[0];
type Source = DB | Tx;
export type Wallet = { kind: "player" | "club"; id: number };
const key = (w: Wallet) => w.kind + "-" + w.id;
export function participation(
  played: number,
  events: number,
  games: number,
  anniversary: boolean,
) {
  const badges = [
    events > 10 && "Once torneos",
    played > 10 && "Once series",
    games >= 2 && "Multijuego",
    anniversary && "Veteranía",
  ].filter((x): x is string => !!x);
  return {
    played,
    events,
    games,
    badges,
    earned: played * coinRates.series + events * coinRates.event,
  };
}
export const coinRates = {
  visit: 1,
  series: 2,
  event: 5,
  win: 3,
  champion: 15,
} as const;
export async function creditVisit(
  db: Source,
  playerId: number,
  at = new Date(),
) {
  const day = new Intl.DateTimeFormat("sv-SE", {
    timeZone: "Europe/Madrid",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(at);
  const rows = await db
    .insert(dailyVisits)
    .values({ playerId, lastDay: day })
    .onConflictDoUpdate({
      target: dailyVisits.playerId,
      set: { lastDay: day, total: sql`${dailyVisits.total}+1` },
      setWhere: sql`${dailyVisits.lastDay} < ${day}`,
    })
    .returning({ total: dailyVisits.total });
  return rows.length > 0;
}
export async function balance(db: Source, w: Wallet) {
  const individuals = w.kind === "player";
  const starts = db
    .select({
      wins: sql<number>`count(distinct ${matches.id}) filter(where ${matches.winnerRegId}=${registrations.id})::int`,
      titles: sql<number>`count(distinct ${tournaments.id}) filter(where ${matches.winnerRegId}=${registrations.id} and ${matches.nextMatchId} is null and ${matches.stage} in ('knockout','final') and ${tournaments.status}='finished')::int`,
      played: sql<number>`count(distinct ${matches.id})::int`,
      events: sql<number>`count(distinct ${tournaments.id})::int`,
      games: sql<number>`count(distinct ${tournaments.gameId})::int`,
    })
    .from(matches)
    .innerJoin(tournaments, eq(matches.tournamentId, tournaments.id))
    .innerJoin(
      registrations,
      sql`${registrations.id} in (${matches.regAId},${matches.regBId})`,
    )
    .leftJoin(
      registrationRoster,
      and(
        eq(registrationRoster.registrationId, registrations.id),
        eq(registrationRoster.playerId, w.id),
      ),
    );
  const [[metrics], [owner], [spent], [visit]] = await Promise.all([
    starts.where(
      and(
        eq(matches.status, "official"),
        sql`${matches.regAId} is not null and ${matches.regBId} is not null`,
        sql`not exists (select 1 from server_rooms sr where sr.match_id=${matches.id} and sr.state in ('forfeit_a','forfeit_b'))`,
        individuals
          ? sql`case when ${matches.prep}->'lineups'->(${registrations.id}::text) is null then ${registrationRoster.role}='starter' else ${matches.prep}->'lineups'->(${registrations.id}::text) @> jsonb_build_array(${registrationRoster.playerId}) end`
          : eq(registrations.clubId, w.id),
      ),
    ),
    individuals
      ? db
          .select({ since: users.createdAt })
          .from(players)
          .innerJoin(users, eq(users.id, players.userId))
          .where(eq(players.id, w.id))
      : db
          .select({ since: clubs.createdAt })
          .from(clubs)
          .where(eq(clubs.id, w.id)),
    db
      .select({ n: sql<number>`coalesce(sum(${redemptions.cost}),0)::int` })
      .from(redemptions)
      .where(
        and(
          eq(redemptions.wallet, key(w)),
          sql`${redemptions.status} <> 'cancelled'`,
        ),
      ),
    individuals
      ? db.select().from(dailyVisits).where(eq(dailyVisits.playerId, w.id))
      : Promise.resolve([]),
  ]);
  const anniversary = new Date(owner?.since ?? Date.now());
  anniversary.setUTCFullYear(anniversary.getUTCFullYear() + 1);
  const p = participation(
    metrics.played,
    metrics.events,
    metrics.games,
    +anniversary < Date.now(),
  );
  const visits = visit?.total ?? 0;
  const earned =
    p.earned +
    visits * coinRates.visit +
    metrics.wins * coinRates.win +
    metrics.titles * coinRates.champion;
  return {
    ...p,
    wins: metrics.wins,
    titles: metrics.titles,
    visits,
    earned,
    spent: spent.n,
    available: Math.max(0, earned - spent.n),
  };
}
export async function redeem(
  db: DB,
  account: number,
  w: Wallet,
  rewardId: number,
  nonce: string,
) {
  return db.transaction(async (tx) => {
    await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${key(w)}))`);
    const [p] = await tx
      .select()
      .from(players)
      .where(eq(players.userId, account));
    if (!p) return "Necesitas una ficha activa.";
    if (
      w.kind === "player"
        ? p.id !== w.id
        : !(
            await tx
              .select()
              .from(clubMembers)
              .where(
                and(
                  eq(clubMembers.playerId, p.id),
                  eq(clubMembers.clubId, w.id),
                  eq(clubMembers.role, "captain"),
                  isNull(clubMembers.leftAt),
                ),
              )
              .for("share")
          ).length
    )
      return "Solo la capitanía puede canjear por el club.";
    if (
      (await tx.select().from(redemptions).where(eq(redemptions.nonce, nonce)))
        .length
    )
      return "Solicitud ya registrada.";
    const [r] = await tx
      .select()
      .from(rewards)
      .where(eq(rewards.id, rewardId))
      .for("update");
    if (!r?.active || r.audience !== w.kind || r.stock < 1)
      return "Recompensa agotada o no disponible.";
    if ((await balance(tx, w)).available < r.cost)
      return "Te faltan Kekos para este canje.";
    await tx.insert(redemptions).values({
      rewardId,
      account,
      clubId: w.kind === "club" ? w.id : null,
      wallet: key(w),
      cost: r.cost,
      nonce,
    });
    await tx
      .update(rewards)
      .set({ stock: r.stock - 1 })
      .where(eq(rewards.id, r.id));
    return "Canje registrado. Organización preparará la entrega.";
  });
}
