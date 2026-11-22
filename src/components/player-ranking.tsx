import Link from "next/link";
import type { ReactNode } from "react";
import { and, asc, desc, eq, isNotNull, ne, or, sql } from "drizzle-orm";
import { getDb } from "@/db";
import {
  clubs,
  matches,
  players,
  registrations,
  registrationRoster,
  tournaments,
} from "@/db/schema";
import { PlayerPortrait } from "./player-portrait";
import { ClubBadge } from "./ui";

type Entry = {
  name: string;
  href: string;
  image: ReactNode;
  wins: number;
  played: number;
  rank: number;
};
function Standings({ label, entries }: { label: string; entries: Entry[] }) {
  return (
    <table
      aria-label={"Ranking de " + (label === "Club" ? "clubes" : "jugadores")}
    >
      <thead>
        <tr>
          <th scope="col">Puesto</th>
          <th scope="col">{label}</th>
          <th scope="col">Jugadas</th>
          <th scope="col">Ganadas</th>
        </tr>
      </thead>
      <tbody>
        {entries.map((r) => (
          <tr key={r.href}>
            <td>#{r.rank}</td>
            <th scope="row">
              <Link href={r.href}>
                {r.image}
                {r.name}
              </Link>
            </th>
            <td>{r.played}</td>
            <td>{r.wins}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
export async function PlayerRanking({
  game,
  limit = 25,
  compact = false,
}: {
  game: { id: number; slug: string; name: string };
  limit?: number;
  compact?: boolean;
}) {
  const db = getDb();
  const series = db
    .select({
      registrationId: registrations.id,
      lineup: sql`${matches.prep}->\'lineups\'->(${registrations.id}::text)`.as("played_lineup"),
      clubId: registrations.clubId,
      won: sql<boolean>`${matches.winnerRegId} = ${registrations.id}`.as("won"),
    })
    .from(matches)
    .innerJoin(tournaments, eq(matches.tournamentId, tournaments.id))
    .innerJoin(
      registrations,
      or(
        eq(registrations.id, matches.regAId),
        eq(registrations.id, matches.regBId),
      ),
    )
    .where(
      and(
        eq(tournaments.gameId, game.id),
        ne(tournaments.status, "draft"),
        eq(matches.status, "official"),
        isNotNull(matches.regAId),
        isNotNull(matches.regBId),
      ),
    )
    .as("series");
  const wins = sql<number>`count(*) filter (where ${series.won})::int`;
  const metrics = {
    wins,
    played: sql<number>`count(*)::int`,
    rank: sql<number>`rank() over (order by ${wins} desc)::int`,
  };
  const [people, teams] = await Promise.all([
    db
      .select({
        nick: players.nick,
        portrait: sql<
          string | null
        >`case when ${players.avatarConsent} then ${players.portrait} end`,
        ...metrics,
      })
      .from(series)
      .innerJoin(
        registrationRoster,
        eq(registrationRoster.registrationId, series.registrationId),
      )
      .innerJoin(players, eq(players.id, registrationRoster.playerId))
      .where(
        and(sql`case when ${series.lineup} is null then ${registrationRoster.role}=\'starter\' else ${series.lineup} @> jsonb_build_array(${registrationRoster.playerId}) end`, eq(players.isMinor, false)),
      )
      .groupBy(
        players.id,
        players.nick,
        players.avatarConsent,
        players.portrait,
      )
      .orderBy(desc(wins), asc(players.nick))
      .limit(limit),
    db
      .select({
        name: clubs.name,
        slug: clubs.slug,
        tag: clubs.tag,
        ...metrics,
      })
      .from(series)
      .innerJoin(clubs, eq(clubs.id, series.clubId))
      .groupBy(clubs.id, clubs.name, clubs.slug, clubs.tag)
      .orderBy(desc(wins), asc(clubs.name))
      .limit(limit),
  ]);
  return (
    <section className="player-ranking" id="ranking">
      <header>
        <div>
          <p className="overline">{game.name}</p>
          <h2>
            Ranking del circuito<i>.</i>
          </h2>
        </div>
        {compact && (
          <Link
            className="link"
            href={"/" + game.slug + "/estadisticas#ranking"}
          >
            Ver clasificación ↗
          </Link>
        )}
      </header>
      <p>
        Ordenado por series oficiales ganadas. Cada titular suma las victorias
        de su equipo. Los empates comparten puesto.
      </p>
      {teams.length ? (
        <div className="rank-panels">
          <section>
            <h3>Jugadores</h3>
            {people.length ? (
              <Standings
                label="Jugador"
                entries={people.map((p) => ({
                  ...p,
                  name: p.nick,
                  href: "/jugadores/" + encodeURIComponent(p.nick),
                  image: <PlayerPortrait nick={p.nick} src={p.portrait} />,
                }))}
              />
            ) : (
              <p>Todavía no hay titulares con estadísticas públicas.</p>
            )}
          </section>
          <section>
            <h3>Clubes</h3>
            <Standings
              label="Club"
              entries={teams.map((c) => ({
                ...c,
                href: "/clubes/" + c.slug,
                image: <ClubBadge slug={c.slug} tag={c.tag} size={44} />,
              }))}
            />
          </section>
        </div>
      ) : (
        <p className="empty-ranking">
          La clasificación se abre con la primera serie oficial del circuito.
        </p>
      )}
    </section>
  );
}
