import Link from "next/link";
import { notFound } from "next/navigation";
import { inArray } from "drizzle-orm";
import { getDb } from "@/db";
import { players } from "@/db/schema";
import { roomAccess } from "@/lib/room-access";
import { playerRooms } from "@/lib/match-chat";
import { latestSheets } from "@/lib/map-sheets";
import { validPrep } from "@/lib/room-prep";
import { matchOverview } from "@/lib/match-overview";
import { pageMeta } from "@/lib/seo";
import { MatchScoreboard } from "@/components/match-scoreboard";
import { Shell } from "@/components/shell";
import { Container } from "@/components/ui";

type Props = { params: Promise<{ id: string }> };
async function fixture(params: Props["params"]) {
  const { id } = await params;
  if (!/^\d{1,9}$/.test(id)) notFound();
  const match = await matchOverview(Number(id));
  if (!match) notFound();
  return match;
}
export async function generateMetadata({ params }: Props) {
  const { m, t, a, b, phase } = await fixture(params);
  return pageMeta(
    `${a?.name ?? "Por decidir"} contra ${b?.name ?? "Por decidir"} · ${phase}`,
    `Encuentro de ${t.name}. Horario, alineaciones y resultado oficial.`,
    "/partidos/" + m.id,
  );
}
export default async function MatchPage({ params }: Props) {
  const match = await fixture(params),
    { m, t, a, b, base, game } = match;
  const db = getDb(),
    squads = validPrep(m)?.lineups;
  const sides = [
    { club: a, ids: (m.regAId && squads?.[m.regAId]) || [] },
    { club: b, ids: (m.regBId && squads?.[m.regBId]) || [] },
  ];
  const ids = sides.flatMap((side) => side.ids);
  const [people, [sheet], access] = await Promise.all([
    ids.length
      ? db
          .select({ id: players.id, nick: players.nick })
          .from(players)
          .where(inArray(players.id, ids))
      : [],
    m.status === "official" && a && b ? latestSheets(db, [m.id]) : [],
    roomAccess(),
  ]);
  const nick = new Map(people.map((p) => [p.id, p.nick]));
  const rooms =
    access && a && b
      ? await playerRooms(db, access.actor, { match: m.id })
      : [];
  return (
    <Shell game={game.slug}>
      <Container className="fixture-public">
        <MatchScoreboard match={match} />
        {(rooms.length > 0 || sheet) && (
          <nav className="fixture-tools" aria-label="Acciones del encuentro">
            {sheet && (
              <Link
                className="cta secondary"
                href={
                  base + "?vista=estadisticas&partido=" + m.id + "#acta-" + m.id
                }
              >
                Ver acta oficial ↗
              </Link>
            )}
            {rooms.length > 0 && (
              <Link className="cta secondary" href={"/cuenta/partidos/" + m.id}>
                Sala y chat del partido ↗
              </Link>
            )}
          </nav>
        )}
        {sheet?.mapSheet?.length ? (
          <section className="hub-panel">
            <h2>Resultados por mapa</h2>
            <ol>
              {sheet.mapSheet.map((map, i) => (
                <li key={i}>
                  {map.name} · Victoria de{" "}
                  {map.winner === "A" ? a?.name : b?.name}
                </li>
              ))}
            </ol>
          </section>
        ) : null}
        <section className="hub-panel">
          <h2>Alineaciones</h2>
          <div className="fixture-rosters">
            {sides.map(({ club, ids }, i) => (
              <article key={i} className="op-card">
                <h3>
                  {club ? (
                    <Link href={"/clubes/" + club.slug}>{club.name} ↗</Link>
                  ) : (
                    "Por decidir"
                  )}
                </h3>
                {ids.length ? (
                  <ul aria-label="Titulares confirmados">
                    {ids.map((id) => (
                      <li key={id}>{nick.get(id)}</li>
                    ))}
                  </ul>
                ) : (
                  <p>
                    {!club
                      ? "Sin equipo asignado"
                      : m.status === "official"
                        ? "Sin quinteto confirmado para este encuentro"
                        : "Pendiente de confirmación"}
                  </p>
                )}
              </article>
            ))}
          </div>
        </section>
        <Link className="link" href={base}>
          Ver {t.name} ↗
        </Link>
      </Container>
    </Shell>
  );
}
