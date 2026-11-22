import {RoomMonitor} from "@/components/room-monitor";
import { CoinHero, RewardArt } from "@/components/coin-catalog";
import { isCreatorDemo } from "@/lib/creator-demo";
import Link from "next/link";
import { randomUUID } from "node:crypto";
import { and, eq, isNull, desc } from "drizzle-orm";
import { getDb } from "@/db";
import { clubMembers, clubs, rewards, redemptions } from "@/db/schema";
import { Shell } from "@/components/shell";
import { Container } from "@/components/ui";
import { Flash } from "@/components/flash";
import { requireMember, back } from "@/lib/guard";
import {
  tournamentEarnings,
  coinRates,
  balance,
  redeem,
  type Wallet,
} from "@/lib/kekos";
const path = "/cuenta/kekos";
async function claim(f: FormData) {
  "use server";
  const u = await requireMember(path),
    nonce = String(f.get("nonce"));
  if (!/^[0-9a-f-]{36}$/i.test(nonce))
    back(path, "error", "Recarga el catálogo.");
  const msg = await redeem(
    getDb(),
    u.id,
    {
      kind: f.get("kind") === "club" ? "club" : "player",
      id: Number(f.get("id")),
    },
    Number(f.get("reward")),
    nonce,
  );
  back(path, msg.startsWith("Canje registrado") ? "ok" : "error", msg);
}
export const metadata = {
  title: "Mi saldo",
  robots: { index: false, follow: false },
};
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ ok?: string; error?: string }>;
}) {
  const u = await requireMember(path),
    db = getDb(),
    p = u.player,
    teams = p
      ? await db
          .selectDistinct({ id: clubs.id, name: clubs.name })
          .from(clubMembers)
          .innerJoin(clubs, eq(clubs.id, clubMembers.clubId))
          .where(
            and(
              eq(clubMembers.playerId, p.id),
              eq(clubMembers.role, "captain"),
              eq(clubs.admission, "approved"),
              isNull(clubMembers.leftAt),
            ),
          )
      : [],
    wallets: { w: Wallet; name: string }[] = p
      ? [
          { w: { kind: "player", id: p.id }, name: p.nick },
          ...teams.map((c) => ({
            w: { kind: "club" as const, id: c.id },
            name: c.name,
          })),
        ]
      : [],
    items = await db
      .select()
      .from(rewards)
      .where(eq(rewards.active, true))
      .orderBy(rewards.cost);
  return (
    <Shell>
      <RoomMonitor intervalMs={30000}/>
      <Container className="landing-wrap coin-hub">
        <Link className="link" href="/cuenta">
          ← Mi cuenta
        </Link>
        <CoinHero wallet />
        <div id="recompensas" />
        {isCreatorDemo() && (
          <small>Catálogo de demostración · entregas simuladas.</small>
        )}
        <Flash {...await searchParams} />
        {!p && (
          <p>
            Tu saldo se activa cuando tienes una ficha de jugador vinculada.
          </p>
        )}
        {await Promise.all(
          wallets.map(async ({ w, name }) => {
            const [b, history, claims] = await Promise.all([
              balance(db, w),
              tournamentEarnings(db, w),
              db
                .select({ r: redemptions, title: rewards.title })
                .from(redemptions)
                .innerJoin(rewards, eq(rewards.id, redemptions.rewardId))
                .where(eq(redemptions.wallet, w.kind + "-" + w.id))
                .orderBy(desc(redemptions.id)),
            ]);
            const goal = items.find(
              (item) =>
                item.audience === w.kind &&
                item.stock > 0 &&
                item.cost > b.available,
            );
            return (
              <section className="feature-copy" key={w.kind + w.id}>
                <small>{w.kind === "club" ? "Club" : "Jugador"}</small>
                <h2>
                  {name} · {b.available} kekos
                </h2>
                <p>
                  {b.played} series · {b.events} torneos · {b.games} {b.games===1?"juego":"juegos"}
                </p>
                <p>
                  {b.badges.join(" · ") ||
                    "Próximas insignias: once series, once torneos, dos juegos o un año de antigüedad."}
                </p>
                <p>
                  {b.played * coinRates.series} kekos por partidos ·{" "}
                  {b.events * coinRates.event} por torneos
                  {b.legacy > 0 &&
                    ` · ${b.legacy} de bonificación histórica`} · {b.spent} en
                  canjes
                </p>
                {history.length > 0 && (
                  <details className="keko-history">
                    <summary>Desglose por torneo</summary>
                    <ul>
                      {history.map((t) => (
                        <li key={t.id}>
                          <b>{t.name}</b>
                          <span>
                            {t.games} {t.games === 1 ? "serie" : "series"} · +
                            {t.points} kekos
                          </span>
                        </li>
                      ))}
                    </ul>
                  </details>
                )}
                {goal && (
                  <div className="coin-goal">
                    <span>Próximo canje por saldo</span>
                    <strong>{goal.title}</strong>
                    <progress
                      value={Math.min(b.available, goal.cost)}
                      max={goal.cost}
                      aria-label={"Progreso para " + goal.title}
                    />
                    <small>Te faltan {goal.cost - b.available} kekos</small>
                  </div>
                )}
                <div className="reward-grid">
                  {items
                    .filter((i) => i.audience === w.kind)
                    .map((i) => (
                      <form className="reward-tile" key={i.id} action={claim}>
                        <RewardArt title={i.title} />
                        <div>
                          <h3>{i.title}</h3>
                          <span>
                            {i.cost} kekos · {i.stock} disponibles
                          </span>
                          <input type="hidden" name="id" value={w.id} />
                          <input type="hidden" name="kind" value={w.kind} />
                          <input type="hidden" name="reward" value={i.id} />
                          <input
                            type="hidden"
                            name="nonce"
                            value={randomUUID()}
                          />
                          <button
                            className="cta"
                            disabled={b.available < i.cost || !i.stock}
                          >
                            Solicitar canje
                          </button>
                        </div>
                      </form>
                    ))}
                </div>
                {claims.map(({ r, title }) => (
                  <p key={r.id}>
                    {title} · {r.cost} kekos ·{" "}
                    {r.status === "pending"
                      ? "Pendiente de entrega"
                      : r.status === "delivered"
                        ? "Entregado"
                        : "Cancelado · saldo devuelto"}
                  </p>
                ))}
              </section>
            );
          }),
        )}
      </Container>
    </Shell>
  );
}
