import { eq } from "drizzle-orm";
import Link from "next/link";
import { getDb } from "@/db";
import { rewards } from "@/db/schema";
import { Shell } from "@/components/shell";
import { Container } from "@/components/ui";
import { CoinHero, CoinMissions, RewardArt } from "@/components/coin-catalog";
import { isCreatorDemo } from "@/lib/creator-demo";
import { pageMeta } from "@/lib/seo";
export const metadata = pageMeta(
  "Kekocoins y recompensas",
  "Consulta los puntos por visita, serie y título y las recompensas disponibles en el circuito amateur FASE1.",
  "/kekocoins",
);
export default async function Page() {
  const catalog = await getDb()
    .select()
    .from(rewards)
    .where(eq(rewards.active, true))
    .orderBy(rewards.cost);
  return (
    <Shell>
      <Container className="landing-wrap coin-hub">
        <CoinHero />
        <section id="recompensas">
          <h2>Catálogo de recompensas</h2>
          {isCreatorDemo() && (
            <p>
              Catálogo de demostración. Las existencias y los canjes son de
              prueba.
            </p>
          )}
          <div className="reward-grid">
            {catalog.map((item) => (
              <article className="reward-tile" key={item.id}>
                <RewardArt title={item.title} />
                <div>
                  <small>
                    {item.audience === "club"
                      ? "Para clubes"
                      : "Para jugadores"}{" "}
                    · {item.stock ? item.stock + " disponibles" : "Agotado"}
                  </small>
                  <h3>{item.title}</h3>
                  <strong>{item.cost} Kekocoins</strong>
                </div>
              </article>
            ))}
          </div>
          {!catalog.length && (
            <p>Organización anunciará aquí la próxima colección.</p>
          )}
        </section>
        <CoinMissions />
        <section className="feature-copy">
          <h2>Cómo se entrega un canje</h2>
          <p>
            Desde tu saldo, solicita un artículo con unidades disponibles. La
            unidad queda reservada y puedes seguir la entrega en tu cuenta. Si
            organización cancela el canje se recuperan los puntos. Las camisetas
            requieren confirmar talla y entrega con organización.
          </p>
          <p>
            Los puntos se obtienen por actividad, son personales o del club y
            sirven para el catálogo. El sistema funciona sin compras de puntos,
            apuestas ni sorteos.
          </p>
          <Link href="/cuenta/kekos" className="cta">
            Abrir mi saldo ↗
          </Link>
        </section>
      </Container>
    </Shell>
  );
}
