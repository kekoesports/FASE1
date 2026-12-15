import Link from "next/link";
import { notFound } from "next/navigation";
import { and, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { games, matches, matchShots } from "@/db/schema";
import { requirePermission } from "@/lib/guard";
import { latestSheets, resultOrigin } from "@/lib/map-sheets";
import { matchesWithClubs } from "@/lib/queries";
import { sheetRoster } from "@/lib/player-lines";

export default async function MatchSheet({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requirePermission("matches.result");
  const id = Number((await params).id);
  if (!Number.isSafeInteger(id) || id < 1) notFound();
  const [row] = await matchesWithClubs(eq(matches.id, id));
  if (!row) notFound();
  if (row.m.status !== "official") {
    const {matchBlockers} = await import("@/lib/match-blockers");
    const [caseFile] = await matchBlockers(id);
    return <><header className="crm-match"><p className="overline">Acta provisional · {row.t.name}</p><h1>{row.a?.name??"Por determinar"} vs {row.b?.name??"Por determinar"}</h1><p>Ronda {row.m.round} · Pendiente de resultado oficial</p></header>
      <section className="crm-sheet"><h2>Estado del encuentro</h2>{caseFile ? <><ul>{caseFile.motivos.map((s,i)=><li key={i}>{s}</li>)}</ul><h3>Evidencia que revisar</h3><ul>{caseFile.evidencia.map((s,i)=><li key={i}>{s}</li>)}</ul>
      {caseFile.capturas.length?caseFile.capturas.map(s=><a className="link" key={s.href} href={s.href}>{s.caption} ↗ </a>):<p>Sin capturas adjuntas.</p>}</> : <p>Sin bloqueos registrados.</p>}
      <Link className="link" href={"/partidos/"+id}>Abrir sala del partido ↗</Link></section></>;
  }
  if (
    !row?.a ||
    !row.b ||
    !row.m.regAId ||
    !row.m.regBId ||
    row.m.status !== "official"
  )
    notFound();
  const db = getDb();
  const [[act], roster, shots, [game]] = await Promise.all([
    latestSheets(db, [id]),
    sheetRoster(db, row.m.regAId, row.m.regBId),
    db
      .select({ id: matchShots.id, caption: matchShots.caption })
      .from(matchShots)
      .where(
        and(
          eq(matchShots.matchId, id),
          eq(matchShots.regA, row.m.regAId),
          eq(matchShots.regB, row.m.regBId),
        ),
      )
      .orderBy(matchShots.id),
    db
      .select({ slug: games.slug })
      .from(games)
      .where(eq(games.id, row.t.gameId)),
  ]);
  if (!act || !game) notFound();
  const teams = { A: row.a.name, B: row.b.name, decider: "Desempate" };
  const path = "/" + game.slug + "/torneos/" + row.t.slug;
  return (
    <>
      <Link className="link" href="/admin/partidos">
        ← Partidos y reclamaciones
      </Link>
      <header className="crm-match">
        <p className="overline">
          Acta oficial · {row.t.name} · BO{row.m.bestOf}
        </p>
        <h1>
          {row.a.name}{" "}
          <em>
            {act.scoreA} – {act.scoreB}
          </em>{" "}
          {row.b.name}
        </h1>
        <p>
          {resultOrigin(act.reason, act.actorId)} · Ronda {row.m.round}
        </p>
        <nav aria-label="Consultar partido">
          <Link href={path + "?vista=cuadro#cuadro"}>Cuadro público ↗</Link>
          <Link href={path + "?vista=estadisticas#edicion"}>
            Estadísticas ↗
          </Link>
          <Link href={"/partidos/" + id}>Sala de arbitraje ↗</Link>
        </nav>
      </header>
      <div className="crm-sheet-grid">
        <section className="crm-sheet">
          <h2>Mapas de la serie</h2>
          {act.mapSheet?.length ? (
            <ol>
              {act.mapSheet.map((m, i) => (
                <li key={i}>
                  <strong>{m.name}{m.rounds && " · "+m.rounds.join("–")+" rondas"}</strong>
                  <span>
                    {m.pick === "decider"
                      ? teams.decider
                      : "Elección de " + teams[m.pick]}{" "}
                    · Gana {teams[m.winner]}
                  </span>
                </li>
              ))}
            </ol>
          ) : (
            <p>Sin mapas registrados.</p>
          )}
        </section>
        <section className="crm-sheet">
          <h2>Capturas del cruce</h2>
          {shots.length ? (
            <ul className="proof-grid">
              {shots.map((s) => (
                <li key={s.id}>
                  <a
                    href={"/api/capturas/" + s.id}
                    target="_blank"
                    rel="noreferrer"
                  >
                    <img src={"/api/capturas/" + s.id} alt={s.caption} />
                    {s.caption} ↗
                  </a>
                </li>
              ))}
            </ul>
          ) : (
            <p>Sin capturas adjuntas.</p>
          )}
        </section>
      </div>
      <section className="crm-sheet">
        <h2>Rendimiento de la serie</h2>
        {act.playerSheet?.length ? (
          <div className="crm-table">
            <table>
              <thead>
                <tr>
                  {[
                    "Jugador",
                    "Club",
                    "Bajas",
                    "Muertes",
                    "Asistencias",
                    "KDA",
                  ].map((t) => (
                    <th key={t}>{t}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {act.playerSheet.map((p) => {
                  const member = roster.find((r) => r.id === p.playerId);
                  return (
                    <tr key={p.playerId}>
                      <th>{member?.nick ?? "Jugador"}</th>
                      <td>{member?.club}</td>
                      <td>{p.kills}</td>
                      <td>{p.deaths}</td>
                      <td>{p.assists}</td>
                      <td>
                        {p.deaths
                          ? ((p.kills + p.assists) / p.deaths).toLocaleString(
                              "es-ES",
                              {
                                minimumFractionDigits: 2,
                                maximumFractionDigits: 2,
                              },
                            )
                          : "Sin muertes"}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <p>Sin estadísticas individuales registradas.</p>
        )}
        <Link className="link" href={"/admin/partidos/" + id + "/rendimiento"}>
          Editar rendimiento ↗
        </Link>
      </section>
    </>
  );
}
