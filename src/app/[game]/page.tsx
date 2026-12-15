import { editionStatus } from "@/lib/edition-status";
import { EditionShelf } from "@/components/edition-shelf";
import { getDb } from "@/db";
import { clubs } from "@/db/schema";
import { NewsCover } from "@/components/news-cover";
import { formatNames } from "@/lib/weekly";
import { pageMeta } from "@/lib/seo";
import { Broadcasts } from "@/components/broadcasts";
import { PlayerRanking } from "@/components/player-ranking";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  Card,
  Eyebrow,
  SectionTitle,
  StatusPill,
  ArrowRight,
  Placeholder,
} from "@/components/ui";
import { MatchList, StandingsTable } from "@/components/competition";
import { LocalTime } from "@/components/local-time";
import {
  currentSeason,
  gameBySlug,
  latestNews,
  publishedRules,
  publishedStandings,
  tournamentsForGame,
  upcomingMatches,
} from "@/lib/queries";
import { fmtDate } from "@/lib/format";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ game: string }>;
}) {
  const g = await gameBySlug((await params).game);
  return g
    ? pageMeta(
        "Circuito de " + g.name + " en España",
        "Torneos amateur y semiprofesionales, clubes y calendario de " +
          g.name +
          " en FASE1.",
        "/" + g.slug,
      )
    : {};
}
export default async function GamePage({
  params,
}: {
  params: Promise<{ game: string }>;
}) {
  const g = await gameBySlug((await params).game);
  if (!g) notFound();
  const slugs = Object.fromEntries(
    (await getDb().select({ id: clubs.id, slug: clubs.slug }).from(clubs)).map(
      (c) => [c.id, c.slug],
    ),
  );
  const season = await currentSeason(g.id);
  const [ts, standings, upcoming, rules, items] = await Promise.all([
    tournamentsForGame(g.id),
    season ? publishedStandings(season.id) : null,
    upcomingMatches(g.id, 4),
    publishedRules(g.id),
    latestNews(3, g.id),
  ]);
  const now=Date.now();
  const entries=ts.map(t=>({ name:t.name,date:t.startsAt.toISOString(),entrants:t.entrants,game:g.name,
    href:"/"+g.slug+"/torneos/"+t.slug,label:editionStatus(t,now),format:formatNames[t.format]+" · BO"+t.bestOf,
    registered:t.registered,slots:t.slots,checks:t.checks,people:t.people,feature:false,
    image:t.status==="finished"?"/arena.webp":"/equipo-arena.webp"}));
  const next=[...ts].reverse().find(t=>editionStatus(t,now)==="Inscripción abierta")
    ?? ts.find(t=>t.status==="live") ?? ts.find(t=>t.status==="checkin") ?? ts[0];
  const open=next && editionStatus(next,now)==="Inscripción abierta";
  return (
    <div className="flex flex-col gap-8"><h1 className="sr-only">Circuito de {g.name}</h1>
      <div className="flex flex-wrap gap-8">
        <Card className="circuit-feature flex min-w-0 flex-[999_1_560px] flex-col gap-5 p-6 sm:p-8">
          {next ? (
            <>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <Eyebrow>
                  Torneo destacado
                </Eyebrow>
                <span className="edition-state">{editionStatus(next,now)}</span>
              </div>
              <img
                className="feature-keko"
                src="/guia-inscripcion.webp"
                alt=""
              />
              <h2 className="m-0 text-[clamp(34px,4.6vw,60px)] font-extrabold uppercase leading-[0.98]">
                <Link href={"/" + g.slug + "/torneos/" + next.slug}>
                  {next.name} ↗
                </Link>
              </h2>
              <dl className="m-0 grid gap-4 [grid-template-columns:repeat(auto-fit,minmax(min(180px,100%),1fr))]">
                <div>
                  <dt className="text-[13px] text-muted">Cuándo</dt>
                  <dd className="m-0 text-lg font-semibold">
                    <LocalTime
                      iso={next.startsAt.toISOString()}
                      mode="datetime"
                    />
                  </dd>
                </div>
                <div>
                  <dt className="text-[13px] text-muted">Formato</dt>
                  <dd className="m-0 text-lg font-semibold">
                    {formatNames[next.format]} · Bo{next.bestOf}
                  </dd>
                </div>
                <div>
                  <dt className="text-[13px] text-muted">Inscripción</dt>
                  <dd className="m-0 text-lg font-semibold">
                    {open
                      ? `Cierra el ${fmtDate(next.registrationClosesAt, { day: "numeric", month: "short" })}`
                      : "Cerrada"}
                  </dd>
                </div>
              </dl>
              <div className="flex flex-col gap-2">
                <div className="flex items-baseline justify-between">
                  <span className="text-sm text-muted">Plazas ocupadas</span>
                  <span className="tnum font-mono text-lg font-semibold">
                    {next.registered} / {next.slots}
                  </span>
                </div>
                <div
                  role="img"
                  aria-label={`${next.registered} de ${next.slots} plazas ocupadas`}
                  className="h-2.5 overflow-hidden rounded-full bg-surface-2"
                >
                  <div
                    className="h-full bg-[var(--accent)]"
                    style={{
                      width: `${Math.min(100, (next.registered / next.slots) * 100)}%`,
                    }}
                  />
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
                {open ? (
                  <Link
                    href={`/cuenta/inscribir/${next.id}`}
                    className="inline-flex min-h-13 items-center gap-3 rounded-[10px] bg-brand px-6 text-[17px] font-extrabold !text-on-brand no-underline"
                  >
                    Inscribir a mi club <ArrowRight />
                  </Link>
                ) : (
                  <Link
                    href={`/${g.slug}/torneos/${next.slug}?vista=cuadro#cuadro`}
                    className="inline-flex min-h-13 items-center gap-3 rounded-[10px] bg-brand px-6 text-[17px] font-extrabold !text-on-brand no-underline"
                  >
                    Ver el cuadro <ArrowRight />
                  </Link>
                )}
                <Link href="#torneos" className="link">
                  Ver todos los torneos
                </Link>
              </div>
            </>
          ) : (
            <>
              <h2 className="sub-title">Prepara tu equipo</h2>
              <p className="m-0 text-muted">
                Todavía no hay torneos anunciados de {g.name}. Puedes solicitar
                la admisión de tu club antes de la próxima convocatoria.
              </p>
              <Link className="cta" href="/equipo">
                Presentar mi equipo ↗
              </Link>
            </>
          )}
        </Card>
        <Card className="flex min-w-0 flex-[1_1_360px] flex-col gap-3 p-7">
          <Eyebrow>Clasificación</Eyebrow>
          <h2 className="m-0 text-[28px] font-extrabold uppercase leading-[1.05]">
            Los cinco primeros
          </h2>
          {standings ? (
            <StandingsTable
              rows={standings.data}
              slugs={slugs}
              limit={5}
              detailed={false}
            />
          ) : (
            <p className="text-muted">Aún no hay clasificación publicada.</p>
          )}
          <Link href={`/${g.slug}/clasificacion`} className="link mt-1">
            Clasificación completa
          </Link>
        </Card>
      </div>
      <EditionShelf rows={entries} game={g.name}/>
      <div className="flex flex-wrap gap-8">
        <Card className="flex min-w-0 flex-[999_1_560px] flex-col gap-3 p-7">
          <Eyebrow>Calendario</Eyebrow>
          <h2 className="m-0 text-[28px] font-extrabold uppercase leading-[1.05]">
            Próximos partidos
          </h2>
          <MatchList rows={upcoming} />
          <Link href={`/${g.slug}/calendario`} className="link mt-1">
            Calendario completo
          </Link>
        </Card>
        <Card className="flex min-w-0 flex-[1_1_360px] flex-col gap-3 p-7">
          <Eyebrow>Normativa</Eyebrow>
          {rules ? (
            <>
              <h2 className="m-0 text-[28px] font-extrabold uppercase leading-[1.05]">
                Versión {rules.version}
              </h2>
              <span className="text-sm text-muted">
                En vigor desde el {fmtDate(rules.effectiveAt)}
              </span>
              <ol className="m-0 mt-1 list-none p-0">
                {rules.sections.map((s, i) => (
                  <li key={i} className="border-t border-line">
                    <Link
                      href={`/${g.slug}/normativa#art-${i + 1}`}
                      className="flex min-h-12 items-center gap-3.5 no-underline hover:text-[var(--accent)]"
                    >
                      <span className="font-mono text-[13px] text-muted">
                        {String(i + 1).padStart(2, "0")}
                      </span>
                      {s.title}
                    </Link>
                  </li>
                ))}
              </ol>
              <Link href={`/${g.slug}/normativa`} className="link mt-1">
                Leer la normativa
              </Link>
            </>
          ) : (
            <p className="text-muted">Sin normativa publicada.</p>
          )}
        </Card>
      </div>
      <PlayerRanking game={g} limit={5} compact />
      {items.length > 0 && (
        <section
          aria-labelledby="noticias-juego"
          className="mt-6 flex flex-col gap-6"
        >
          <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2">
            <SectionTitle id="noticias-juego" size="md">
              Noticias de {g.name}
            </SectionTitle>
            <Link href="/noticias" className="link">
              Todas las noticias
            </Link>
          </div>
          <div className="grid gap-6 [grid-template-columns:repeat(auto-fit,minmax(min(300px,100%),1fr))]">
            {items.map((r) => (
              <article key={r.n.id} className="flex flex-col gap-3.5">
                <NewsCover slug={r.n.slug} game={g.slug} />
                <span className="text-[13px] text-muted">
                  {fmtDate(r.n.publishAt)}
                </span>
                <h3 className="m-0 text-[22px] font-semibold leading-[1.2]">
                  <Link
                    href={`/noticias/${r.n.slug}`}
                    className="no-underline hover:underline"
                  >
                    {r.n.title}
                  </Link>
                </h3>
              </article>
            ))}
          </div>
        </section>
      )}
      <Broadcasts game={g.id} />
    </div>
  );
}

