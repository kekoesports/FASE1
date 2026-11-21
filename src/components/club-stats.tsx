import Link from "next/link";
import { clubBySlug } from "@/lib/queries";
import { fmtDate } from "@/lib/format";
type ClubData = NonNullable<Awaited<ReturnType<typeof clubBySlug>>>;
export function ClubStats({ data }: { data: ClubData }) {
  const { events, played, titles } = data;
  const wins = played.filter((m) => m.won).length,
    losses = played.length - wins,
    rate = played.length ? Math.round((100 * wins) / played.length) : 0;
  const maps = new Map<
    string,
    {
      name: string;
      game: string;
      own: number;
      opponent: number;
      decider: number;
      wins: number;
      played: number;
    }
  >();
  const gameNames = new Map(events.map((e) => [e.g.id, e.g.name]));
  for (const m of played)
    for (const v of m.maps) {
      const key = m.gameId + ":" + v.name.toLowerCase(),
        row = maps.get(key) ?? {
          name: v.name,
          game: gameNames.get(m.gameId) ?? "",
          own: 0,
          opponent: 0,
          decider: 0,
          wins: 0,
          played: 0,
        };
      row.played++;
      if (v.pick === m.side) row.own++;
      else if (v.pick === "decider") row.decider++;
      else row.opponent++;
      if (v.winner === m.side) row.wins++;
      maps.set(key, row);
    }
  const tournamentsPlayed = new Set(played.map((m) => m.event)).size;
  return (
    <div className="club-insights">
      <section className="club-record">
        <p className="overline">Historial competitivo</p>
        <h2>Rendimiento del club.</h2>
        <div className="record-kpis">
          {[
            [tournamentsPlayed, tournamentsPlayed === 1 ? "Torneo disputado" : "Torneos disputados"],
            [titles.length, titles.length === 1 ? "Título" : "Títulos"],
            [played.length, played.length === 1 ? "Serie oficial" : "Series oficiales"],
          ].map(([n, label]) => (
            <div key={label}>
              <strong>{n}</strong>
              <span>{label}</span>
            </div>
          ))}
        </div>
        {played.length ? (
          <>
            <div
              className="record-meter"
              role="img"
              aria-label={wins + " victorias y " + losses + " derrotas"}
            >
              <span style={{ width: rate + "%" }} />
            </div>
            <div className="record-labels">
              <b>
                {wins} ganadas · {rate}%
              </b>
              <span>{losses} perdidas</span>
            </div>
          </>
        ) : (
          <p>Las series confirmadas aparecerán aquí.</p>
        )}
      </section>
      <section className="op-card">
        <h2>Torneos y resultados</h2>
        {events.length ? (
          events.map((e) => {
            const results = played.filter((m) => m.event === e.t.id);
            return (
              <details key={e.t.id}>
                <summary>
                  {e.t.name} · {fmtDate(e.t.startsAt)} ·{" "}
                  {results.length
                    ? results.filter((x) => x.won).length +
                      " G / " +
                      results.filter((x) => !x.won).length +
                      " P"
                    : "Sin series oficiales"}
                </summary>
                <Link
                  className="link"
                  href={"/" + e.g.slug + "/torneos/" + e.t.slug}
                >
                  Ver torneo ↗
                </Link>
                {results.map((m) => (
                  <p key={m.id}>
                    {m.won ? "Victoria" : "Derrota"} · {m.score.join("–")}{" "}
                    contra {m.rival} · {m.origin}
                  </p>
                ))}
              </details>
            );
          })
        ) : (
          <p>Todavía no hay inscripciones.</p>
        )}
      </section>
      <section className="op-card">
        <h2>Elecciones de mapa</h2>
        {maps.size ? (
          <>
            <p>
              Mapas de series oficiales con acta desglosada. Cada elección
              indica quién eligió el mapa.
            </p>
            <div className="map-overflow">
              <table>
                <thead>
                  <tr>
                    {[
                      "Juego / mapa",
                      "Propias",
                      "Rival",
                      "Desempate",
                      "G / P",
                    ].map((x) => (
                      <th scope="col" key={x}>
                        {x}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {[...maps]
                    .sort(
                      (a, b) =>
                        b[1].own - a[1].own ||
                        a[1].name.localeCompare(b[1].name),
                    )
                    .map(([key, m]) => (
                      <tr key={key}>
                        <th scope="row">
                          <small>{m.game}</small>
                          {m.name}
                        </th>
                        <td>{m.own}</td>
                        <td>{m.opponent}</td>
                        <td>{m.decider}</td>
                        <td>
                          {m.wins} / {m.played - m.wins}
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </>
        ) : (
          <p>
            El árbitro puede registrar los mapas y sus elecciones al cerrar una
            serie de CS2 o VALORANT.
          </p>
        )}
      </section>
    </div>
  );
}
