import { and, eq, gt, desc, or, isNull } from "drizzle-orm";
import { getDb } from "@/db";
import { broadcasts, clubs, games, tournaments } from "@/db/schema";
export async function Broadcasts({
  game,
  tournament,
  club,
}: {
  game?: number;
  tournament?: number;
  club?: number;
}) {
  const rows = await getDb()
    .select({ b: broadcasts, club: clubs.name, game: games.short })
    .from(broadcasts)
    .innerJoin(games, eq(games.id, broadcasts.gameId))
    .leftJoin(clubs, eq(clubs.id, broadcasts.clubId))
    .leftJoin(tournaments, eq(tournaments.id, broadcasts.tournamentId))
    .where(
      and(
        eq(games.visible, true),
        or(isNull(clubs.id), eq(clubs.admission, "approved")),
        or(isNull(tournaments.id), eq(tournaments.status, "live")),
        gt(broadcasts.liveUntil, new Date()),
        game ? eq(broadcasts.gameId, game) : undefined,
        tournament ? eq(broadcasts.tournamentId, tournament) : undefined,
        club ? eq(broadcasts.clubId, club) : undefined,
      ),
    )
    .orderBy(desc(broadcasts.liveUntil))
    .limit(16);
  if (!rows.length) return null;
  return (
    <section className="live-block">
      <h2>{tournament ? "Retransmisión oficial" : "Creadores en directo"}</h2>
      <div className="channel-grid">
        {rows.map(({ b, club, game }) => (
          <a
            className="channel-tile"
            href={b.channel}
            key={b.id}
            target={b.demo ? undefined : "_blank"}
            rel="noopener noreferrer"
          >
            <small>
              <i /> {b.demo ? "LIVE DE EJEMPLO" : "EN DIRECTO"} · {game}
            </small>
            <strong>{b.label} ↗</strong>
            <span>{club ?? "Organización FASE1"} · Ver canal</span>
          </a>
        ))}
      </div>
    </section>
  );
}
