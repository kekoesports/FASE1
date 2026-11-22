import Link from "next/link";
import { desc, eq, and, ne } from "drizzle-orm";
import { notFound } from "next/navigation";
import { getDb } from "@/db";
import {
  clubs,
  standingsVersions,
  tournaments,
  type StandingRow,
} from "@/db/schema";
import { pageMeta } from "@/lib/seo";
import { gameBySlug, seasonsForGame } from "@/lib/queries";
import { StandingsTable } from "@/components/competition";
import { SectionTitle, ClubBadge } from "@/components/ui";
import { fmtDate } from "@/lib/format";
export async function generateMetadata({
  params,
}: {
  params: Promise<{ game: string }>;
}) {
  const g = await gameBySlug((await params).game);
  return g
    ? pageMeta(
        "Clasificación de " + g.name,
        "Clasificación oficial por temporada y etapa.",
        "/" + g.slug + "/clasificacion",
      )
    : {};
}
function atStage(rows: StandingRow[], id: number) {
  return rows
    .flatMap((r) => {
      const b = r.breakdown.find((b) => b.tournamentId === id);
      return b
        ? [
            {
              ...r,
              position: b.placement,
              total: b.points,
              shared: rows.some(
                (o) =>
                  o.clubId !== r.clubId &&
                  o.breakdown.some(
                    (x) => x.tournamentId === id && x.placement === b.placement,
                  ),
              ),
              tiebreak: undefined,
              breakdown: [b],
            },
          ]
        : [];
    })
    .sort(
      (a, b) => a.position - b.position || a.clubName.localeCompare(b.clubName),
    );
}
export default async function Page({
  params,
  searchParams,
}: {
  params: Promise<{ game: string }>;
  searchParams: Promise<{
    temporada?: string;
    version?: string;
    etapa?: string;
  }>;
}) {
  const g = await gameBySlug((await params).game);
  if (!g) notFound();
  const q = await searchParams,
    db = getDb(),
    ss = await seasonsForGame(g.id),
    season = q.temporada ? ss.find((s) => s.id === Number(q.temporada)) : ss[0];
  if (q.temporada && !season) notFound();
  const [vs, cs, ts] = await Promise.all([
    season
      ? db
          .select()
          .from(standingsVersions)
          .where(eq(standingsVersions.seasonId, season.id))
          .orderBy(desc(standingsVersions.version))
      : [],
    db.select({ id: clubs.id, slug: clubs.slug }).from(clubs),
    db
      .select()
      .from(tournaments)
      .where(and(eq(tournaments.gameId, g.id), ne(tournaments.status, "draft")))
      .orderBy(tournaments.startsAt, tournaments.id),
  ]);
  const v = q.version ? vs.find((v) => v.version === Number(q.version)) : vs[0],
    stages = ts.filter((t) =>
      v?.data.some((r) => r.breakdown.some((b) => b.tournamentId === t.id)),
    ),
    stage = stages.find((t) => t.id === Number(q.etapa)),
    rows = v ? (stage ? atStage(v.data, stage.id) : v.data) : [],
    priorStage = stage ? stages[stages.indexOf(stage) - 1] : null,
    prior = stage
      ? priorStage
        ? atStage(v!.data, priorStage.id)
        : null
      : vs.find((s) => v && s.version < v.version)?.data,
    slugs = Object.fromEntries(cs.map((c) => [c.id, c.slug]));
  const path = "/" + g.slug + "/clasificacion",
    base = path + "?temporada=" + season?.id + "&version=" + v?.version;
  return (
    <div className="standing-view">
      <SectionTitle as="h1">Clasificación de temporada</SectionTitle>
      {ss.length > 1 && (
        <form className="filter-bar">
          <label>
            Temporada{" "}
            <select name="temporada" defaultValue={season?.id}>
              {ss.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} · {s.year}
                </option>
              ))}
            </select>
          </label>
          <button className="cta">Ver clasificación</button>
        </form>
      )}
      {v ? (
        <>
          <header className="standing-head">
            <div>
              <p className="overline">
                {g.short} · {season?.year}
              </p>
              <h2>{stage?.name ?? season?.name}</h2>
              <p>
                {season?.closedAt && v.version === vs[0]?.version
                  ? "Clasificación final"
                  : "Clasificación publicada"}{" "}
                · Versión oficial n.º {v.version} · Publicada el{" "}
                {fmtDate(v.publishedAt)}
              </p>
            </div>
            {rows[0] && (
              <ClubBadge
                tag={rows[0].tag}
                slug={slugs[rows[0].clubId]}
                size={68}
              />
            )}
          </header>
          <nav aria-label="Etapas de la temporada" className="stage-tabs">
            <Link href={base} aria-current={!stage ? "page" : undefined}>
              Acumulada
            </Link>
            {stages.map((t, i) => (
              <Link
                key={t.id}
                href={base + "&etapa=" + t.id}
                aria-current={stage?.id === t.id ? "page" : undefined}
              >
                Etapa {i + 1} · {t.name}
              </Link>
            ))}
          </nav>
          {vs.length > 1 && (
            <form className="filter-bar">
              <input type="hidden" name="temporada" value={season?.id} />
              <label>
                Publicación oficial
                <select name="version" defaultValue={v.version}>
                  {vs.map((s) => (
                    <option key={s.id} value={s.version}>
                      Versión {s.version}
                    </option>
                  ))}
                </select>
              </label>
              <button className="link">Consultar histórico</button>
            </form>
          )}
          <StandingsTable
            rows={rows}
            slugs={slugs}
            previous={
              prior
                ? Object.fromEntries(prior.map((r) => [r.clubId, r.position]))
                : undefined
            }
          />
          <p>
            {prior
              ? stage
                ? "Variación frente a la etapa anterior de esta temporada."
                : "Variación frente a la publicación oficial anterior de esta temporada."
              : "Primera referencia disponible."}{" "}
            Abre una fila para consultar los puntos y la plantilla.
          </p>
        </>
      ) : (
        <p>Aún no hay clasificación publicada.</p>
      )}
      {ts.some((t) => t.format === "groups") && (
        <section className="feature-copy">
          <h2>Ligas de grupos</h2>
          {ts
            .filter((t) => t.format === "groups")
            .map((t) => (
              <Link
                key={t.id}
                className="link"
                href={
                  "/" + g.slug + "/torneos/" + t.slug + "?vista=cuadro#cuadro"
                }
              >
                {t.name} · Tabla de jornadas ↗
              </Link>
            ))}
        </section>
      )}
    </div>
  );
}
