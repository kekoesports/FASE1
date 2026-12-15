import {careerAwards} from "./profile-awards";
import { and, eq, inArray, isNull, sql } from "drizzle-orm";
import { admitted } from "./membership";
import type { DB } from "@/db";
import {
  clubs,
  players,
  clubMembers,
  tournaments,
  redemptions,
  rewards,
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
  titles = 0,
) {
  const badges = careerAwards({played,events,games,anniversary}).filter(a=>a.unlocked).map(a=>a.title);
  return {
    played,
    events,
    games,
    badges,
    earned: played * coinRates.series + events * coinRates.event + titles * coinRates.title,
  };
}
export const coinRates = { series: 2, event: 5, title: 15 } as const;
const earned = sql<number>`(played * ${coinRates.series} + events * ${coinRates.event} + titles * ${coinRates.title} + legacy)::int`;
const available = sql<number>`greatest(0, ${earned} - spent)::int`;
export async function balance(db: Source, w: Wallet) {
  const [r] = await db
    .select({
      played: sql<number>`played`,
      events: sql<number>`events`,
      games: sql<number>`games`,
      titles: sql<number>`titles`,
      legacy: sql<number>`legacy`,
      spent: sql<number>`spent`,
      earned,
      available,
      anniversary: sql<boolean>`since + interval '1 year' <= now()`,
    })
    .from(sql`keko_reward_balances`)
    .where(sql`wallet=${key(w)}`);
  const row = r ?? {
    played: 0,
    events: 0,
    games: 0,
    titles: 0,
    legacy: 0,
    spent: 0,
    earned: 0,
    available: 0,
    anniversary: false,
  };
  return {
    ...participation(row.played, row.events, row.games, row.anniversary, row.titles),
    ...row,
  };
}
export async function tournamentEarnings(db: Source, w: Wallet) {
  return db
    .select({
      id: tournaments.id,
      name: tournaments.name,
      games: sql<number>`games`,
      champion: sql<boolean>`champion`,
      points: sql<number>`(games * ${coinRates.series} + (games > 0)::int * ${coinRates.event} + champion::int * ${coinRates.title})::int`,
    })
    .from(sql`(
      select tournament_id, coalesce(a.games,0) as games, t.wallet is not null as champion
      from (select tournament_id,count(distinct match_id)::int as games from keko_activity
            where wallet=${key(w)} group by tournament_id) a
      full join (select tournament_id,wallet from keko_title_wallets where wallet=${key(w)}) t using(tournament_id)
    ) activity`)
    .innerJoin(tournaments, sql`${tournaments.id}=activity.tournament_id`)
    .orderBy(sql`${tournaments.id} desc`);
}
export async function kekoRanking(db: Source, kind: Wallet["kind"]) {
  const owners =
    kind === "player"
      ? sql`select 'player-'||p.id as wallet,p.nick as name from players p join fase1_members fm on fm.id=p.user_id`
      : sql`select 'club-'||id as wallet,name from clubs where admission='approved'`;
  return db
    .select({
      name: sql<string>`o.name`,
      earned,
      available,
      played: sql<number>`played`,
      events: sql<number>`events`,
      position: sql<number>`(dense_rank() over(order by ${available} desc))::int`,
    })
    .from(sql`keko_reward_balances join (${owners}) o using(wallet)`)
    .where(sql`${earned} > 0`)
    .orderBy(sql`${available} desc, o.name, wallet`);
}
export const wallpaperPack = "Pack de fondos FASE1";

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
    if (!(await admitted(tx, account))) return "Necesitas acceso de miembro.";
    if (!p) return "Necesitas una ficha activa.";
    if (
      w.kind === "player"
        ? p.id !== w.id
        : !(
            await tx
              .select()
              .from(clubMembers)
              .innerJoin(clubs, eq(clubs.id, clubMembers.clubId))
              .where(
                and(
                  eq(clubs.admission, "approved"),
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
    if (r.title === wallpaperPack) {
      const [prior] = await tx.select({id:redemptions.id}).from(redemptions).where(and(
        eq(redemptions.wallet,key(w)), eq(redemptions.rewardId,rewardId),
        inArray(redemptions.status,["pending","delivered"])
      )).limit(1);
      if (prior) return "Ya tienes este pack. Consulta tu entrega en Mis recompensas.";
    }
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
