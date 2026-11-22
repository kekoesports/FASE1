import {pageMeta} from "@/lib/seo";
import {PerformanceTable} from "@/components/performance-table";
import { PlayerRanking } from "@/components/player-ranking";
import Link from "next/link";
import { matchesWithClubs } from "@/lib/queries";
import { and, eq, ne, sql, count, countDistinct, isNotNull } from "drizzle-orm";
import { Activity } from "lucide-react";
import { getDb } from "@/db";
import { games, tournaments, registrations, matches } from "@/db/schema";
import { gameBySlug } from "@/lib/queries";
import { notFound } from "next/navigation";
export async function generateMetadata({params}:{params:Promise<{game:string}>}){const g=await gameBySlug((await params).game);return g?pageMeta("Estadísticas de "+g.name,"Consulta estadísticas del circuito amateur y semiprofesional de "+g.name+" en España.","/"+g.slug+"/estadisticas"):{};}
export default async function GameStats({
  params,
}: {
  params: Promise<{ game: string }>;
}) {
  const selected = await gameBySlug((await params).game);
  if (!selected) notFound();
  const db = getDb();
  const filter = and(
    eq(games.visible, true),
    ne(tournaments.status, "draft"),
    eq(games.id, selected.id),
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
    .where(
      and(
        filter,
        eq(matches.status, "official"),
        isNotNull(matches.regAId),
        isNotNull(matches.regBId),
      ),
    );
  const [[events], [teamsRow], [matchesRow], recent] = await Promise.all([
    base,
    teams,
    played,
    matchesWithClubs(
      and(
        eq(tournaments.gameId, selected.id),
        ne(tournaments.status, "draft"),
        eq(matches.status, "official"),
        isNotNull(matches.regAId),
        isNotNull(matches.regBId),
      ),
      8,
    ),
  ]);
  return (
    <div className="game-stats">
      <header className="feature-panel">
        <div>
          <p className="overline">
            <Activity size={16} /> Datos del circuito
          </p>
          <h1>
            Estadísticas de {selected.name}
            <em>.</em>
          </h1>
          <p>Torneos publicados, clubes inscritos y resultados oficiales.</p>
        </div>
      </header>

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
      <PerformanceTable gameId={selected.id}/>
      <PlayerRanking game={selected}/>
      <section className="score-feed">
        <h2>Últimos resultados</h2>
        {recent.length ? (
          recent.map(({ m, t, a, b }) => (
            <Link
              href={"/" + selected.slug + "/torneos/" + t.slug + "?vista=cuadro#edicion"}
              key={m.id}
            >
              <small>{t.name}</small>
              <strong>
                {a?.name}{" "}
                <b>
                  {m.scoreA}–{m.scoreB}
                </b>{" "}
                {b?.name}
              </strong>
              <span aria-hidden="true">↗</span>
            </Link>
          ))
        ) : (
          <p>Las actas aparecerán al confirmarse los primeros resultados.</p>
        )}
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
    </div>
  );
}
