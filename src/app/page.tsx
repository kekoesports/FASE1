import {pageMeta,publicOrigin} from "@/lib/seo";
import {NewsCover} from "@/components/news-cover";
import {Broadcasts} from "@/components/broadcasts";
import { PartnerCampaigns } from "@/components/partner-campaigns";
import { ClubBadge, clubBadgeImage } from "@/components/ui";
import { HomeCarousel } from "@/components/home-carousel";
import { getDb } from "@/db";
import { homeBanners, clubs, registrations, tournaments } from "@/db/schema";
import { and, asc, eq, ne } from "drizzle-orm";
import { SponsorStrip } from "@/components/sponsor-strip";
import { CircuitCard } from "@/components/circuit-card";
import { CircuitGuide } from "@/components/circuit-guide";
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
import { Container } from "@/components/ui";
import { latestNews, tournamentsForGame } from "@/lib/queries";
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
export function generateMetadata(){return pageMeta("FASE1 · Torneos de esports en España","Circuito amateur y semiprofesional de VALORANT, LoL y CS2. Sigue los Opens, solicita el acceso de tu club u organiza un torneo para tu comunidad.","/")}
export default async function Home() {
  const [gs, items, banners, partners, participants] = await Promise.all([
    visibleGames(),
    latestNews(6),
    getDb()
      .select()
      .from(homeBanners)
      .where(eq(homeBanners.active, true))
      .orderBy(asc(homeBanners.sort), asc(homeBanners.id)),
    getDb()
      .select({
        id: clubs.id,
        name: clubs.name,
        tag: clubs.tag,
        slug: clubs.slug,
      })
      .from(clubs)
      .where(and(eq(clubs.partner, true), eq(clubs.admission, "approved")))
      .orderBy(asc(clubs.name)),
    getDb().selectDistinct({id:clubs.id,name:clubs.name,tag:clubs.tag,slug:clubs.slug}).from(clubs)
      .innerJoin(registrations,eq(registrations.clubId,clubs.id))
      .innerJoin(tournaments,eq(registrations.tournamentId,tournaments.id))
      .where(and(eq(clubs.admission,"approved"),ne(registrations.status,"withdrawn"),ne(tournaments.status,"draft")))
      .orderBy(asc(clubs.name)),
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
    <Shell tactical>
      <link rel="preload" as="image" href="/arena-760.webp" media="(max-width:760px)" fetchPriority="high"/>
      <link rel="preload" as="image" href="/arena.webp" media="(min-width:761px)" fetchPriority="high"/>
      <link rel="preload" as="font" type="font/woff2" href="/fonts/archivo-latin-800-normal.woff2" crossOrigin="anonymous"/>
      <Container className="home-wrap">{publicOrigin()&&<script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify({"@context":"https://schema.org","@type":"SportsOrganization",name:"FASE1",url:publicOrigin(),sport:"Esports",parentOrganization:{"@type":"Organization",name:"Mesa de Clubes"}}).replace(/</g,"\\u003c")}}/>}
        {process.env.FASE1_LOCAL_QA === "1" && <p className="calendar-timezone">Estás en la copia de pruebas técnicas. <a className="link" href="http://127.0.0.1:3001/">Abrir la demo completa de FASE1 ↗</a></p>}
        <HomeCarousel
          banners={banners}
          firstTitle={t?.name ?? "Circuito FASE1"}
        >
          <article className="arena-hero featured-arena">
            <picture className="mobile-arena-art" aria-hidden="true">
              <source media="(max-width:680px) and (orientation:portrait)" srcSet="/arena-760.webp"/>
              <img src="data:image/gif;base64,R0lGODlhAQABAAD/ACwAAAAAAQABAAACADs=" alt="" fetchPriority="high"/>
            </picture>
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
        </HomeCarousel>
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
              <CircuitCard
                key={g.id}
                slug={g.slug}
                name={g.name}
                short={g.short}
                availability={openCount(opens)}
              />
            ))}
          </ul>
        </section>
        <SponsorStrip />
        <section className="editorial" aria-labelledby="noticias">
          <div className="section-line">
            <div>
              <p className="overline">Desde la arena</p>
              <h2 id="noticias">
                Noticias<i>.</i>
              </h2>
            </div>
            <Link href="/noticias" className="link">
              Todas las noticias ↗
            </Link>
          </div>
          {items.length ? (
            <div className="news-grid">
              {items.map(({ n, game }, i) => (
                <article key={n.id}>
                  <Link href={"/noticias/" + n.slug}>
                    <NewsCover slug={n.slug} game={game?.slug}/>
                    <div className="news-copy">
                      <small>
                        {game?.name ?? "FASE1"} · {fmtDate(n.publishAt)}
                      </small>
                      <h3>{n.title}</h3>
                      <p>{n.excerpt}</p>
                    </div>
                  </Link>
                </article>
              ))}
            </div>
          ) : (
            <p>Las convocatorias y crónicas del circuito aparecerán aquí.</p>
          )}
        </section>
        <Broadcasts/><CircuitGuide />
        <PartnerCampaigns/>

        <section className="partner-band">
            <div className="section-line">
              <h2>
                Clubes partners<i>.</i>
              </h2>
              <Link className="link" href="/clubes">
                Ver clubes ↗
              </Link>
            </div>
            <div className="club-marks">
              {!partners.length && <Link className="link" href="/alta">Presentar mi club ↗</Link>}
              {partners.map((c) => (
                <Link key={c.id} href={"/clubes/" + c.slug}>
                  <ClubBadge slug={c.slug} tag={c.tag} size={48}/>
                  <strong>{c.name}</strong>
                  <ArrowUpRight size={16} />
                </Link>
              ))}
            </div>
          </section>
        {participants.length>0 && <section className="partner-band"><div className="section-line"><h2>Clubes participantes<i>.</i></h2><Link href="/clubes" className="link">Directorio de clubes ↗</Link></div>
          <div className="club-marks">{participants.toSorted((a,b)=>Number(!!clubBadgeImage(b.slug))-Number(!!clubBadgeImage(a.slug))).slice(0,8).map(c=><Link key={c.id} href={"/clubes/"+c.slug}><ClubBadge slug={c.slug} tag={c.tag} size={48}/><strong>{c.name}</strong><ArrowUpRight size={16}/></Link>)}</div>
        </section>}
      </Container>
    </Shell>
  );
}
