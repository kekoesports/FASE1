import {RoomMonitor} from "@/components/room-monitor";
import { eq } from "drizzle-orm";
import Link from "next/link";
import { getDb } from "@/db";
import { rewards } from "@/db/schema";
import { Shell } from "@/components/shell";
import { Container } from "@/components/ui";
import { CoinHero, CoinMissions, RewardArt } from "@/components/coin-catalog";
import { isCreatorDemo } from "@/lib/creator-demo";
import { requireMember } from "@/lib/guard";
import { kekoRanking } from "@/lib/kekos";
import { PlayerPortrait } from "@/components/player-portrait";
export const metadata = {
  title: "Recompensas",
  robots: { index: false, follow: false },
};
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ tabla?: string; pagina?: string }>;
}) {
  const u = await requireMember("/recompensas");
  const query = await searchParams,
    kind = query.tabla === "clubes" ? "club" : "player";
  const ranking = await kekoRanking(getDb(), kind);
  const pages = Math.max(1, Math.ceil(ranking.length / 20));
  const page = Math.min(
    pages,
    Math.max(1, Number.parseInt(query.pagina ?? "1", 10) || 1),
  );
  const link = (p: number) =>
    `/recompensas?tabla=${kind === "club" ? "clubes" : "jugadores"}&pagina=${p}#ranking`;
  const catalog = await getDb()
    .select()
    .from(rewards)
    .where(eq(rewards.active, true))
    .orderBy(rewards.cost);
  return (
    <Shell>
      <RoomMonitor intervalMs={30000}/>
      <Container className="landing-wrap coin-hub">
        <CoinHero />
        <section id="ranking" className="feature-copy keko-ranking">
          <h2>Ranking de kekos</h2>
          <p>
            Por saldo disponible tras los canjes. Los empates comparten puesto.
          </p>
          <nav aria-label="Ranking de kekos">
            {["jugadores", "clubes"].map((tab, i) => (
              <Link
                className="cta secondary"
                key={tab}
                aria-current={
                  (i === 0) === (kind === "player") ? "page" : undefined
                }
                href={`?tabla=${tab}#ranking`}
              >
                {i ? "Clubes" : "Jugadores"}
              </Link>
            ))}
          </nav>
          {kind === "player" && u.player && (
            <p>
              {ranking.some((r) => r.name === u.player!.nick)
                ? "Tu puesto · #" +
                  ranking.find((r) => r.name === u.player!.nick)!.position
                : "Tu primera serie oficial te incorporará al ranking."}
            </p>
          )}
          {ranking.length ? (
            <table>
              <thead>
                <tr>
                  <th>Puesto</th>
                  <th>{kind === "club" ? "Club" : "Jugador"}</th>
                  <th>Saldo</th>
                </tr>
              </thead>
              <tbody>
                {ranking.slice((page - 1) * 20, page * 20).map((row) => (
                  <tr key={row.name}>
                    <td>#{row.position}</td>
                    <th scope="row">
                      {kind === "player" && (
                        <PlayerPortrait nick={row.name} size={32} />
                      )}{" "}
                      {row.name}
                      {kind === "player" &&
                        row.name === u.player?.nick &&
                        " · Tú"}
                    </th>
                    <td>{row.available}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <p>El ranking se abre con la primera participación oficial.</p>
          )}
          {pages > 1 && (
            <nav aria-label="Páginas del ranking">
              {page > 1 && <Link href={link(page - 1)}>← Anterior</Link>} {page}{" "}
              / {pages}{" "}
              {page < pages && <Link href={link(page + 1)}>Siguiente →</Link>}
            </nav>
          )}
        </section>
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
                  <strong>{item.cost} kekos</strong>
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
