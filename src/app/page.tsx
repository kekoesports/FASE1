import Link from "next/link";
import {
  ArrowUpRight,
  CalendarDays,
  UsersRound,
  Layers3,
  ChevronRight,
} from "lucide-react";
import { Shell } from "@/components/shell";
import { visibleGames } from "@/components/site";
import { Container, Eyebrow, SectionTitle, Placeholder } from "@/components/ui";
import { activeSponsors, latestNews, tournamentsForGame } from "@/lib/queries";
import { fmtDate } from "@/lib/format";
function openCount(opens: Awaited<ReturnType<typeof tournamentsForGame>>) {
  const n = opens.filter(
    (t) =>
      t.status === "registration" &&
      +t.registrationClosesAt >= Date.now() &&
      t.registered < t.slots,
  ).length;
  return n === 1
    ? "1 torneo con inscripción abierta"
    : n + " torneos con inscripción abierta";
}
export const dynamic = "force-dynamic";
export default async function Home() {
  const [gs, sponsors, items] = await Promise.all([
    visibleGames(),
    activeSponsors(),
    latestNews(5),
  ]);
  const catalog = await Promise.all(
    gs.map(async (game) => ({
      game,
      opens: await tournamentsForGame(game.id),
    })),
  );
  const ordered = catalog
    .flatMap(({ game, opens }) => opens.map((t) => ({ ...t, game })))
    .sort((a, b) => +a.startsAt - +b.startsAt);
  const t =
    ordered.find(
      (t) =>
        t.status === "registration" && +t.registrationClosesAt >= Date.now(),
    ) ??
    ordered.find((t) => t.status === "live") ??
    ordered.at(-1);
  const [featured, ...rest] = items;
  const date = t
    ? new Intl.DateTimeFormat("es-ES", {
        timeZone: t.timezone,
        day: "numeric",
        month: "short",
      }).format(t.startsAt)
    : "";
  const open =
    t?.status === "registration" &&
    t.registrationClosesAt.getTime() > Date.now() &&
    t.registered < t.slots;
  return (
    <Shell>
      <Container className="home-wrap">
        <article className="arena-hero">
          <div className="arena-copy">
            <p className="arena-kicker">
              <span />{" "}
              {t
                ? t.game.name + " / El torneo destacado"
                : "Circuito de esports"}
            </p>
            <h1>
              {t?.name ?? "Circuito FASE1"}
              <i>.</i>
            </h1>
            {t && (
              <div className="arena-meta">
                <span>
                  <CalendarDays />
                  {date}
                </span>
                <span>
                  <UsersRound />
                  {t.slots} equipos
                </span>
                <span>
                  <Layers3 />
                  BO{t.bestOf}
                </span>
              </div>
            )}
            <div className="arena-actions">
              {t && (
                <Link
                  className="cta"
                  href={
                    open
                      ? "/cuenta/inscribir/" + t.id
                      : "/" + t.game.slug + "/torneos/" + t.slug
                  }
                >
                  {open ? "Inscribir mi equipo" : "Ver torneo"}{" "}
                  <ArrowUpRight size={18} />
                </Link>
              )}
              {t && open && (
                <Link
                  className="ghost"
                  href={"/" + t.game.slug + "/torneos/" + t.slug}
                >
                  Ficha del torneo <ChevronRight size={16} />
                </Link>
              )}
            </div>
          </div>
          <div className="hero-index" aria-hidden="true">
            F/1
          </div>
        </article>
        <section id="circuitos">
          <div className="section-line">
            <div>
              <p className="overline">Competiciones por juego</p>
              <h2>
                Elige tu circuito<i>.</i>
              </h2>
            </div>
            <span className="counter">
              {String(gs.length).padStart(2, "0")} JUEGOS
            </span>
          </div>
          <ul className="circuit-grid">
            {catalog.map(({ game: g, opens }) => (
              <li key={g.id} data-game={g.slug} className="circuit">
                <Link href={"/" + g.slug} aria-label={"Entrar en " + g.name}>
                  <div className="circuit-print">
                    <b aria-hidden="true">{g.short}</b>
                    <span aria-hidden="true">↗</span>
                  </div>
                  <div className="circuit-info">
                    <h2>{g.name}</h2>
                    <p>{openCount(opens)}</p>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </Container>
      {sponsors.length > 0 && (
        <section
          aria-labelledby="patrocinadores"
          className="border-y border-line bg-bg-raised"
        >
          <Container className="flex flex-col gap-5 py-8">
            <h2 id="patrocinadores" className="m-0">
              <Eyebrow>Patrocinadores</Eyebrow>
            </h2>
            <div className="overflow-hidden">
              <ul className="marquee flex w-max list-none gap-4 p-0">
                {[...sponsors, ...sponsors].map((s, i) => (
                  <li
                    key={`${s.id}-${i}`}
                    aria-hidden={i >= sponsors.length ? true : undefined}
                  >
                    <a
                      href={s.url}
                      rel="noopener sponsored"
                      tabIndex={i >= sponsors.length ? -1 : undefined}
                      className={`flex h-[84px] w-[200px] items-center justify-center rounded-[10px] border border-dashed font-mono text-xs font-semibold uppercase tracking-[0.06em] no-underline ${s.tier === "principal" ? "border-muted text-ink" : "border-line text-muted"}`}
                    >
                      {s.name}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          </Container>
        </section>
      )}

      {items.length > 0 && (
        <Container className="flex flex-col gap-8 pb-22 pt-18">
          <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2">
            <SectionTitle id="noticias">Noticias</SectionTitle>
            <Link href="/noticias" className="link">
              Todas las noticias
            </Link>
          </div>
          <div className="flex flex-wrap gap-8">
            {featured && (
              <article
                data-game={featured.game?.slug}
                className="flex min-w-0 flex-[999_1_560px] flex-col gap-5"
              >
                <div className="relative">
                  <Placeholder
                    label="IMAGEN DE LA NOTICIA"
                    className="h-[300px] rounded-[var(--radius-card)] sm:h-[380px]"
                  />
                  {featured.game && (
                    <span className="absolute bottom-5 left-5 rounded-md bg-bg px-3 py-1.5 text-[13px] font-semibold tracking-[0.06em]">
                      {featured.game.name}
                    </span>
                  )}
                </div>
                <span className="text-sm text-muted">
                  {fmtDate(featured.n.publishAt)}
                </span>
                <h3 className="m-0 text-[clamp(28px,3vw,38px)] font-extrabold leading-[1.08]">
                  <Link
                    href={`/noticias/${featured.n.slug}`}
                    className="no-underline hover:underline"
                  >
                    {featured.n.title}
                  </Link>
                </h3>
                <p className="m-0 max-w-[640px] text-[17px] text-muted">
                  {featured.n.excerpt}
                </p>
              </article>
            )}
            <div className="flex min-w-0 flex-[1_1_380px] flex-col">
              {rest.map((r, i) => (
                <article
                  key={r.n.id}
                  data-game={r.game?.slug}
                  className={`flex gap-4 py-5 ${i ? "border-t border-line" : "pt-0"}`}
                >
                  <div
                    aria-hidden
                    className="placeholder-art h-[100px] w-[132px] shrink-0 rounded-[10px]"
                  />
                  <div className="flex min-w-0 flex-col gap-1.5">
                    <span className="text-[13px] text-muted">
                      {r.game?.name ?? "Liga"} ·{" "}
                      {fmtDate(r.n.publishAt, {
                        day: "numeric",
                        month: "short",
                      })}
                    </span>
                    <h3 className="m-0 text-xl font-semibold leading-[1.2]">
                      <Link
                        href={`/noticias/${r.n.slug}`}
                        className="no-underline hover:underline"
                      >
                        {r.n.title}
                      </Link>
                    </h3>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </Container>
      )}
    </Shell>
  );
}
