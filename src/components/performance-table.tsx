import Link from "next/link";
import { getDb } from "@/db";
import { gamePlayerTotals } from "@/lib/player-lines";
import { isCreatorDemo } from "@/lib/creator-demo";
export async function PerformanceTable({
  gameId,
  tournamentId,
}: {
  gameId: number;
  tournamentId?: number;
}) {
  const rows = await gamePlayerTotals(getDb(), gameId, tournamentId);
  return (
    <section className="performance-table hub-panel">
      <p className="overline">Actas individuales</p>
      <h2>Rendimiento de jugadores</h2>
      <p>
        Totales de series con estadísticas registradas, ordenados por bajas. El
        KDA se calcula dividiendo bajas más asistencias entre muertes.{" "}
        {isCreatorDemo() && "Las cifras de esta demo son de ejemplo."}
      </p>
      {rows.length ? (
        <div className="stat-scroll">
          <table>
            <caption className="sr-only">
              {tournamentId
                ? "Estadísticas individuales del torneo"
                : "Estadísticas individuales del circuito"}
            </caption>
            <thead>
              <tr>
                {[
                  "Jugador",
                  "Series",
                  "Bajas",
                  "Muertes",
                  "Asist.",
                  "K/D",
                  "KDA",
                ].map((k) => (
                  <th scope="col" key={k}>
                    {k}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((p) => (
                <tr key={p.nick}>
                  <th scope="row">
                    <Link href={"/jugadores/" + encodeURIComponent(p.nick)}>
                      {p.nick}
                    </Link>
                  </th>
                  <td>{p.series}</td>
                  <td>{p.kills}</td>
                  <td>{p.deaths}</td>
                  <td>{p.assists}</td>
                  <td>
                    {p.deaths
                      ? (p.kills / p.deaths).toLocaleString("es-ES", {
                          maximumFractionDigits: 2,
                        })
                      : "Sin muertes"}
                  </td>
                  <td>
                    {p.deaths
                      ? ((p.kills + p.assists) / p.deaths).toLocaleString(
                          "es-ES",
                          { maximumFractionDigits: 2 },
                        )
                      : "Sin muertes"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p>
          Cuando organización registre el primer desglose individual, aparecerá
          aquí.
        </p>
      )}
    </section>
  );
}
