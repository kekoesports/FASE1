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
import { requireUser, back } from "@/lib/guard";
import { balance, redeem, type Wallet } from "@/lib/kekos";
const path = "/cuenta/kekos";
async function claim(f: FormData) {
  "use server";
  const u = await requireUser(path),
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
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ ok?: string; error?: string }>;
}) {
  const u = await requireUser(path),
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
            const [b, claims] = await Promise.all([
              balance(db, w),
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
                  {name} · {b.available} Kekos
                </h2>
                <p>
                  {b.played} series · {b.events} torneos · {b.games} juegos
                </p>
                <p>
                  {b.badges.join(" · ") ||
                    "Próximas insignias: once series, once torneos, dos juegos o un año de antigüedad."}
                </p>
                <p>
                  {b.visits} visitas premiadas · {b.wins} victorias · {b.titles}{" "}
                  títulos · {b.spent} puntos en canjes
                </p>
                {goal && (
                  <div className="coin-goal">
                    <span>Próximo canje por saldo</span>
                    <strong>{goal.title}</strong>
                    <progress
                      value={Math.min(b.available, goal.cost)}
                      max={goal.cost}
                      aria-label={"Progreso para " + goal.title}
                    />
                    <small>Te faltan {goal.cost - b.available} Kekocoins</small>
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
                            {i.cost} Kekos · {i.stock} disponibles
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
                    {title} · {r.cost} Kekos ·{" "}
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
