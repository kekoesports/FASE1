import Link from "next/link";
import { Shell } from "@/components/shell";
import { visibleGames } from "@/components/site";
import { Container, Eyebrow, SectionTitle, Placeholder, ArrowRight, StatusPill } from "@/components/ui";
import { activeSponsors, gameStatusLine, latestNews } from "@/lib/queries";
import { fmtDate } from "@/lib/format";

export const dynamic = "force-dynamic";

const SECTIONS = [["torneos", "Torneos Open"], ["normativa", "Normativa"], ["clasificacion", "Clasificación"], ["calendario", "Calendario"]] as const;

export default async function Home() {
  const [gs, sponsors, items] = await Promise.all([visibleGames(), activeSponsors(), latestNews(5)]);
  const status = await Promise.all(gs.map((g) => gameStatusLine(g.id)));
  const [featured, ...rest] = items;
  return (
    <Shell>
      <Container className="flex flex-col gap-9 pb-18 pt-14">
        <div className="flex flex-col gap-3">
          <Eyebrow>Temporada 2026-27 · Liga de clubes amateur</Eyebrow>
          <SectionTitle as="h1" size="xl">Elige tu juego</SectionTitle>
        </div>
        <ul className="grid list-none gap-5 p-0 [grid-template-columns:repeat(auto-fit,minmax(min(320px,100%),1fr))]">
          {gs.map((g, i) => (
            <li key={g.id} data-game={g.slug} className="game-card flex flex-col overflow-hidden rounded-[var(--radius-card)] border border-line bg-surface">
              <div className="game-card-art placeholder-art relative h-[340px] overflow-hidden sm:h-[400px]">
                <span className="absolute right-4 top-4 rounded-md border border-dashed border-bg px-2.5 py-1 font-mono text-[11px] font-semibold tracking-[0.08em] text-bg">IMAGEN DEL JUEGO</span>
                <span aria-hidden className="absolute -bottom-7 left-4 text-[170px] font-extrabold leading-none tracking-[-0.04em] text-bg">{g.short}</span>
              </div>
              <div className="flex flex-1 flex-col gap-3.5 p-6">
                <h2 className="m-0 text-[30px] font-extrabold uppercase leading-[1.05]">{g.name}</h2>
                <span className="self-start"><StatusPill status={status[i].kind === "live" ? "live" : status[i].kind === "registration" ? "registration" : "official"} label={status[i].text} /></span>
                <nav aria-label={`Secciones de ${g.name}`} className="flex flex-wrap gap-x-4 gap-y-1">
                  {SECTIONS.map(([s, l]) => <Link key={s} href={`/${g.slug}/${s}`} className="py-1.5 text-sm text-muted hover:text-ink">{l}</Link>)}
                </nav>
                <Link href={`/${g.slug}`} className="mt-auto flex min-h-13 items-center justify-between rounded-[10px] bg-[var(--accent)] px-5 text-[17px] font-extrabold text-bg no-underline">
                  Entrar <ArrowRight />
                </Link>
              </div>
            </li>
          ))}
        </ul>
      </Container>

      <section aria-labelledby="patrocinadores" className="border-y border-line bg-bg-raised">
        <Container className="flex flex-col gap-5 py-8">
          <h2 id="patrocinadores" className="m-0"><Eyebrow>Patrocinadores</Eyebrow></h2>
          <div className="overflow-hidden">
            <ul className="marquee flex w-max list-none gap-4 p-0">
              {[...sponsors, ...sponsors].map((s, i) => (
                <li key={`${s.id}-${i}`} aria-hidden={i >= sponsors.length ? true : undefined}>
                  <a href={s.url} rel="noopener sponsored" tabIndex={i >= sponsors.length ? -1 : undefined}
                    className={`flex h-[84px] w-[200px] items-center justify-center rounded-[10px] border border-dashed font-mono text-xs font-semibold uppercase tracking-[0.06em] no-underline ${s.tier === "principal" ? "border-muted text-ink" : "border-line text-muted"}`}>
                    {s.name}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </Container>
      </section>

      <Container className="flex flex-col gap-8 pb-22 pt-18">
        <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2">
          <SectionTitle id="noticias">Noticias</SectionTitle>
          <Link href="/noticias" className="link">Todas las noticias</Link>
        </div>
        <div className="flex flex-wrap gap-8">
          {featured && (
            <article data-game={featured.game?.slug} className="flex min-w-0 flex-[999_1_560px] flex-col gap-5">
              <div className="relative">
                <Placeholder label="IMAGEN DE LA NOTICIA" className="h-[300px] rounded-[var(--radius-card)] sm:h-[380px]" />
                {featured.game && <span className="absolute bottom-5 left-5 rounded-md bg-bg px-3 py-1.5 text-[13px] font-semibold tracking-[0.06em]">{featured.game.name}</span>}
              </div>
              <span className="text-sm text-muted">{fmtDate(featured.n.publishAt)}</span>
              <h3 className="m-0 text-[clamp(28px,3vw,38px)] font-extrabold leading-[1.08]"><Link href={`/noticias/${featured.n.slug}`} className="no-underline hover:underline">{featured.n.title}</Link></h3>
              <p className="m-0 max-w-[640px] text-[17px] text-muted">{featured.n.excerpt}</p>
            </article>
          )}
          <div className="flex min-w-0 flex-[1_1_380px] flex-col">
            {rest.map((r, i) => (
              <article key={r.n.id} data-game={r.game?.slug} className={`flex gap-4 py-5 ${i ? "border-t border-line" : "pt-0"}`}>
                <div aria-hidden className="placeholder-art h-[100px] w-[132px] shrink-0 rounded-[10px]" />
                <div className="flex min-w-0 flex-col gap-1.5">
                  <span className="text-[13px] text-muted">{r.game?.name ?? "Liga"} · {fmtDate(r.n.publishAt, { day: "numeric", month: "short" })}</span>
                  <h3 className="m-0 text-xl font-semibold leading-[1.2]"><Link href={`/noticias/${r.n.slug}`} className="no-underline hover:underline">{r.n.title}</Link></h3>
                </div>
              </article>
            ))}
          </div>
        </div>
      </Container>
    </Shell>
  );
}
