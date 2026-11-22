import Link from "next/link";
import { asc, eq, inArray } from "drizzle-orm";
import { getDb } from "@/db";
import { players, registrationRoster, type PlayerLine } from "@/db/schema";
import { isCreatorDemo } from "@/lib/creator-demo";
import { validPrep } from "@/lib/room-prep";
import type { MatchOverview } from "@/lib/match-overview";
import { ClubBadge } from "./ui";
import { PlayerPortrait } from "./player-portrait";

export async function FixtureLineups({
  match,
  lines,
  canEdit,
}: {
  match: MatchOverview;
  lines: PlayerLine[] | null;
  canEdit: boolean;
}) {
  const { m, a, b, game } = match;
  const sides = [
    { club: a, reg: m.regAId },
    { club: b, reg: m.regBId },
  ];
  const regs = sides.flatMap((s) => (s.reg === null ? [] : [s.reg]));
  const roster = regs.length
    ? await getDb()
        .select({
          id: players.id,
          nick: players.nick,
          portrait: players.portrait,
          consent: players.avatarConsent,
          minor: players.isMinor,
          reg: registrationRoster.registrationId,
          role: registrationRoster.role,
        })
        .from(registrationRoster)
        .innerJoin(players, eq(players.id, registrationRoster.playerId))
        .where(inArray(registrationRoster.registrationId, regs))
        .orderBy(asc(players.nick))
    : [];
  const stats = new Map(lines?.map((p) => [p.playerId, p]));
  const demo = isCreatorDemo();
  const official = m.status === "official" && !!a && !!b;
  const prep = validPrep(m);
  return (
    <section className="fixture-squads" aria-labelledby="fixture-squads-title">
      <div className="squads-heading">
        <h2 id="fixture-squads-title">Alineaciones</h2>
        {demo && <small>Avatares de muestra</small>}
        {official && canEdit && (
          <Link className="link" href={`/admin/partidos/${m.id}/rendimiento`}>
            Editar estadísticas ↗
          </Link>
        )}
      </div>
      {official && (
        <p className="squads-caption">
          {!lines?.length
            ? "Estadísticas individuales pendientes del acta."
            : "Estadísticas de la serie · Bajas, muertes, asistencias y KDA."}
          {demo && !!lines?.length && " Datos de ejemplo."}
        </p>
      )}
      <div className="fixture-rosters">
        {sides.map(({ club, reg }, i) => {
          const confirmed = reg ? prep?.lineups?.[reg] : undefined;
          const members = roster.filter(
            (p) =>
              p.reg === reg &&
              (confirmed
                ? confirmed.includes(p.id)
                : p.role === "starter" || (official && stats.has(p.id))),
          );
          const bye = !club && m.status === "official";
          const status = !club
            ? bye
              ? "Pase directo"
              : "Por decidir"
            : confirmed
              ? "Quinteto confirmado"
              : m.status === "official"
                ? "Convocatoria registrada"
                : "Quinteto provisional";
          return (
            <article key={i} className="squad-card">
              <header>
                <ClubBadge tag={club?.tag ?? "—"} slug={club?.slug} size={48} />
                <div>
                  <small>{status}</small>
                  <h3>
                    {club ? (
                      <Link href={"/clubes/" + club.slug}>{club.name} ↗</Link>
                    ) : bye ? (
                      "Sin rival"
                    ) : (
                      "Equipo pendiente"
                    )}
                  </h3>
                </div>
              </header>
              {members.length ? (
                <table className="squad-players">
                  <caption className="sr-only">
                    {status} · {club?.name}
                  </caption>
                  <thead className={official ? undefined : "sr-only"}>
                    <tr>
                      <th scope="col">Jugador</th>
                      {official && (
                        <>
                          <th scope="col">
                            <abbr title="Bajas">B</abbr>
                          </th>
                          <th scope="col">
                            <abbr title="Muertes">M</abbr>
                          </th>
                          <th scope="col">
                            <abbr title="Asistencias">A</abbr>
                          </th>
                          <th scope="col">
                            <abbr title="(Bajas + asistencias) / muertes">
                              KDA
                            </abbr>
                          </th>
                        </>
                      )}
                    </tr>
                  </thead>
                  <tbody>
                    {members.map((p) => {
                      const line =
                        !p.minor && official ? stats.get(p.id) : undefined;
                      const portrait =
                        p.consent && !p.minor ? p.portrait : null;
                      const fallback =
                        game.slug === "counter-strike-2"
                          ? `/avatares/tactico-${i === 0 ? "local" : "visitante"}.webp`
                            : `/avatares/pixel-${p.id % 32}.webp`;
                      return (
                        <tr key={p.id}>
                          <th scope="row">
                            <Link
                              className="squad-player"
                              href={"/jugadores/" + encodeURIComponent(p.nick)}
                            >
                              <PlayerPortrait
                                nick={p.nick}
                                src={portrait || fallback}
                                size={44}
                              />
                              <span>{p.nick}</span>
                            </Link>
                          </th>
                          {official && (
                            <>
                              <td>{line?.kills ?? "—"}</td>
                              <td>{line?.deaths ?? "—"}</td>
                              <td>{line?.assists ?? "—"}</td>
                              <td>
                                {!line ? (
                                  "—"
                                ) : line.deaths ? (
                                  (
                                    (line.kills + line.assists) /
                                    line.deaths
                                  ).toLocaleString("es-ES", {
                                    maximumFractionDigits: 2,
                                  })
                                ) : (
                                  <abbr title="Sin muertes">S/M</abbr>
                                )}
                              </td>
                            </>
                          )}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              ) : (
                !bye && (
                  <p className="squads-caption">
                    {club
                      ? "Convocatoria pendiente."
                      : "Se asignará al resolverse el cruce anterior."}
                  </p>
                )
              )}
            </article>
          );
        })}
      </div>
    </section>
  );
}
