import Link from "next/link";
import { and, eq, ne, sql, count, countDistinct } from "drizzle-orm";
import { Activity } from "lucide-react";
import { Shell } from "@/components/shell";
import { Container } from "@/components/ui";
import { getDb } from "@/db";
import { games, tournaments, registrations, matches } from "@/db/schema";
import { visibleGames } from "@/components/site";
import { notFound } from "next/navigation";
export const metadata = { title: "Estadísticas" };
export default async function Estadisticas({
  searchParams,
}: {
  searchParams: Promise<{ juego?: string }>;
}) {
  const { juego } = await searchParams,
    db = getDb(),
    gs = await visibleGames();
  const selected = gs.find((g) => g.slug === juego);
  if (juego && !selected) notFound();
  const filter = and(
    eq(games.visible, true),
    ne(tournaments.status, "draft"),
    selected ? eq(games.id, selected.id) : undefined,
  );
  const base = db
    .select({
      total: count(),
      finished: sql<number>`count(*) filter (where ${tournaments.status} = 'finished')::int`,
    })
    .from(tournaments)
    .innerJoin(games, eq(games.id, tournaments.gameId))
    .where(filter);
  const teams = db
    .select({ total: countDistinct(registrations.clubId) })
    .from(registrations)
    .innerJoin(tournaments, eq(tournaments.id, registrations.tournamentId))
    .innerJoin(games, eq(games.id, tournaments.gameId))
    .where(and(filter, ne(registrations.status, "withdrawn")));
  const played = db
    .select({ total: count() })
    .from(matches)
    .innerJoin(tournaments, eq(tournaments.id, matches.tournamentId))
    .innerJoin(games, eq(games.id, tournaments.gameId))
    .where(and(filter, eq(matches.status, "official")));
  const byGame = db
    .select({ id: games.id, n: count(tournaments.id) })
    .from(games)
    .leftJoin(
      tournaments,
      and(eq(tournaments.gameId, games.id), ne(tournaments.status, "draft")),
    )
    .where(
      and(
        eq(games.visible, true),
        selected ? eq(games.id, selected.id) : undefined,
      ),
    )
    .groupBy(games.id);
  const [[events], [teamsRow], [matchesRow], bars] = await Promise.all([
    base,
    teams,
    played,
    byGame,
  ]);
  return (
    <Shell active="estadisticas">
      <Container className="landing-wrap">
        <header className="feature-panel">
          <div>
            <p className="overline">
              <Activity size={16} /> Datos del circuito
            </p>
            <h1>
              Estadísticas<em>.</em>
            </h1>
            <p>Torneos publicados, clubes inscritos y resultados oficiales.</p>
          </div>
        </header>
        <nav className="filter-row" aria-label="Filtrar estadísticas">
          {[{ slug: "", name: "Todos los juegos" }, ...gs].map((g) => (
            <Link
              aria-current={g.slug === (juego ?? "") ? "page" : undefined}
              href={g.slug ? "/estadisticas?juego=" + g.slug : "/estadisticas"}
              key={g.slug}
            >
              {g.name}
            </Link>
          ))}
        </nav>
        <div className="stat-grid">
          {[
            ["Torneos", events.total],
            ["Clubes participantes", teamsRow.total],
            ["Partidos oficiales", matchesRow.total],
            ["Torneos finalizados", events.finished],
          ].map(([label, value]) => (
            <article key={label}>
              <strong>{value}</strong>
              <h2>{label}</h2>
            </article>
          ))}
        </div>
        <section className="op-card">
          <h2>Torneos por circuito</h2>
          {gs
            .filter((g) => !selected || g.id === selected.id)
            .map((g) => {
              const n = bars.find((b) => b.id === g.id)?.n ?? 0;
              return (
                <div className="stat-bar" key={g.id}>
                  <span>{g.name}</span>
                  <meter
                    min={0}
                    max={Math.max(1, ...bars.map((b) => b.n))}
                    value={n}
                    aria-label={g.name}
                  />
                  <b>{n}</b>
                </div>
              );
            })}
        </section>
        {!matchesRow.total && (
          <details className="stat-example">
            <summary>Ver un ejemplo de torneo finalizado</summary>
            <p>Ejemplo ficticio · Copa del chat</p>
            <div className="stat-grid">
              {[
                ["Torneos", 1],
                ["Clubes participantes", 8],
                ["Partidos oficiales", 7],
                ["Torneos finalizados", 1],
              ].map(([key, value]) => (
                <article key={key}>
                  <strong>{value}</strong>
                  <h3>{key}</h3>
                </article>
              ))}
            </div>
          </details>
        )}
      </Container>
    </Shell>
  );
}
