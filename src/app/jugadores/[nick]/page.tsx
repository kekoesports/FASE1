import { latestPlayerPerformance } from '@/lib/player-lines';
import { TrophyCabinet } from "@/components/trophy-cabinet";
import { CareerBoard, PublicAccounts } from "@/components/career-board";
import { Guestbook } from "@/components/profile-guestbook";
import {pageMeta} from "@/lib/seo";
import {eq} from "drizzle-orm";
import {players} from "@/db/schema";
import {balance} from "@/lib/kekos";import {getDb} from "@/db";
import { PlayerPortrait } from "@/components/player-portrait";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Shell } from "@/components/shell";
import { Container, SectionTitle, Card, ClubBadge, Eyebrow } from "@/components/ui";
import { playerProfile } from "@/lib/queries";
import { profileFixtures } from "@/lib/queries";
import { ProfileFixtures } from "@/components/profile-fixtures";
import { admitted } from "@/lib/membership";
import { currentUser } from "@/lib/auth";
import { playerRooms } from "@/lib/match-chat";
import { publicAccounts } from "@/lib/player-identity";
import { fmtDate, placementLabel } from "@/lib/format";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ nick: string }> }) {
  const {nick}=await params;
  const [p]=await getDb().select({minor:players.isMinor}).from(players).where(eq(players.nick,nick));
  return (!p||p.minor)?{title:nick,robots:{index:false,follow:false}}:pageMeta(nick,"Trayectoria competitiva, torneos y palmarés de "+nick+" en FASE1.","/jugadores/"+encodeURIComponent(nick));
}

export default async function Perfil({ params, searchParams }: { params: Promise<{ nick: string }>; searchParams:Promise<{paginaFirmas?:string;avisoFirma?:string}> }) {
  const data = await playerProfile((await params).nick);
  if (!data) notFound();
  const { player, game, memberships, trophies, history, season } = data;
  const viewer=await currentUser();
  const owner=viewer?.player?.id===player.id;
  const showRewards = owner && await admitted(getDb(), viewer.id);
  const query=await searchParams;
  const signaturePage=Math.min(100000,Math.max(1,parseInt(query.paginaFirmas??"1",10)||1));
  const rooms=owner?await playerRooms(getDb(),player.id):[];
  const captainRooms=rooms.filter(r=>memberships.some(({m})=>!m.leftAt && m.role==="captain" && m.gameId===r.gameId && m.clubId===(r.ownReg===r.regA?r.clubA:r.ownReg===r.regB?r.clubB:0)));
  const [honors,accounts,fixtures,lastPlayed]=await Promise.all([
    !player.isMinor||owner?balance(getDb(),{kind:"player",id:player.id}):null,
    player.isMinor?[]:publicAccounts(getDb(),player.id),
    !player.isMinor||owner?profileFixtures({player:player.id,extra:rooms.map(r=>r.id)}):[],
    (!player.isMinor || owner) ? latestPlayerPerformance(getDb(),player.id) : null,
  ]);
  const current = memberships.find((m) => !m.m.leftAt && m.g.id === player.mainGameId) ?? memberships.find((m) => !m.m.leftAt);
  const titles = trophies.filter((t) => t.tt.tier !== "silver").length;
  const finals = history.filter((h) => h.placement === 1 || h.placement === 2).length;
  const hasSeasonTrophy = trophies.some((t) => t.tt.tier === "season" && t.s?.id === season?.id);
  // Menores: solo nick y palmarés
  const minor = player.isMinor;
  const since = memberships.length ? memberships[memberships.length - 1].m.joinedAt : player.createdAt;

  return (
    <Shell active="jugadores" game={minor?undefined:game?.slug}>
      <div className="border-b border-line bg-bg-raised">
        <Container className="flex flex-wrap items-center gap-x-10 gap-y-7 py-12">
          <PlayerPortrait nick={player.nick} src={!minor && player.avatarConsent ? player.portrait : null} size={148}/>
          <div className="flex min-w-0 flex-[999_1_420px] flex-col gap-3.5">
            <Eyebrow>Jugador{!minor && game ? ` · ${game.name}` : ""}</Eyebrow>
            <h1 className="profile-name">{player.nick}</h1>
            {!minor && (
              <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
                {current && <Link href={`/clubes/${current.c.slug}`} className="inline-flex min-h-11 items-center gap-2.5 no-underline hover:underline"><ClubBadge slug={current.c.slug} tag={current.c.tag} size={32} /><span className="text-[17px] font-semibold">{current.c.name}</span></Link>}
                <span className="text-[15px] text-muted">En la liga desde {fmtDate(since, { month: "long", year: "numeric" })}</span>
              </div>
            )}
          </div>
          <nav aria-label="Secciones del perfil" className="career-links"><a href="#vitrina">Vitrina</a>{honors&&<a href="#awards">Insignias</a>}{!minor&&<a href="#firmas">Firmas</a>}</nav>
          {owner&&<nav className="profile-tools" aria-label="Mi perfil"><Link href="/cuenta">Mi cuenta</Link>{showRewards && <Link href="/cuenta/kekos">Mis recompensas</Link>}<Link href="/cuenta/conexiones">Cuentas conectadas</Link>{memberships.some(({m})=>!m.leftAt&&m.role==="captain")&&<Link href="/equipo">Gestionar equipo</Link>}</nav>}
          <dl className="profile-metrics">
            {honors&&<Card className="flex flex-col gap-1 p-4"><dt>Kekos disponibles</dt><dd>{honors.available}</dd></Card>}
            {[["Títulos", titles, "text-gold"], ["Finales", finals, ""], ["Torneos", history.length, ""]].map(([l, v, c]) => (
              <Card key={l as string} className="flex flex-col gap-1 p-4"><dt className="text-[13px] text-muted">{l}</dt><dd className={`tnum m-0 font-mono text-4xl font-semibold leading-none ${c}`}>{v}</dd></Card>
            ))}
          </dl>
        </Container>
      </div>

      <Container className="flex flex-col gap-14 pb-22 pt-14">
        {(!minor||owner)&&<ProfileFixtures rows={fixtures} captainIds={captainRooms.map(r=>r.id)}/>}
        {lastPlayed && <section className="hub-panel" id="ultimo-rendimiento">
          <h2>Último partido con estadísticas</h2>
          <Link className="link" href={"/partidos/"+lastPlayed.id}>{lastPlayed.edition} ↗</Link>
          <p>{lastPlayed.kills} bajas · {lastPlayed.deaths} muertes · {lastPlayed.assists} asistencias · {lastPlayed.deaths ? ((lastPlayed.kills+lastPlayed.assists)/lastPlayed.deaths).toLocaleString("es-ES",{maximumFractionDigits:2})+" KDA" : "Sin muertes"}</p>
        </section>}
        {!minor&&<PublicAccounts accounts={accounts}/>}
        <section aria-labelledby="vitrina" className="cabinet-section">
          <SectionTitle id="vitrina">Vitrina</SectionTitle>
          <TrophyCabinet items={trophies.map(t=>({id:t.tr.id,edition:t.t?.id??t.s?.id??t.tr.id,
            name:t.t?.name??t.s?.name??"Temporada",tier:t.tt.tier,
            detail:[t.g?.name,fmtDate(t.t?.startsAt??t.tr.awardedAt),"con "+t.c.name].filter(Boolean).join(" · "),
            href:t.t&&t.g?"/"+t.g.slug+"/torneos/"+t.t.slug:undefined}))}/>
          {season&&!hasSeasonTrophy&&<p className="season-goal"><strong>Por conseguir</strong> Campeón de la {season.name.toLowerCase()} · {season.finalsAt?"Se decide el "+fmtDate(season.finalsAt,{day:"numeric",month:"long"}):"Se decide en las finales"}</p>}
        </section>
        {honors&&<CareerBoard career={honors}/>}
        {!minor&&<Guestbook nick={player.nick} id={player.id} viewer={viewer} page={signaturePage} notice={query.avisoFirma}/>}
        <div className="flex flex-wrap gap-8">
          <section aria-labelledby="historial" className="flex min-w-0 flex-[999_1_560px] flex-col gap-4">
            <SectionTitle id="historial" size="md">Historial</SectionTitle>
            <Card>
              <ul className="m-0 list-none p-0">
                {history.map((h, i) => (
                  <li key={h.r.id} className={`flex flex-wrap items-center gap-x-5 gap-y-2 px-5 py-4 ${i ? "border-t border-line" : ""}`}>
                    <span className="w-[104px] shrink-0 text-sm text-muted">{fmtDate(h.t.startsAt)}</span>
                    <div className="flex min-w-0 flex-[1_1_240px] flex-col">
                      <Link href={`/${h.g.slug}/torneos/${h.t.slug}`} className="text-[17px] font-semibold no-underline hover:underline">{h.t.name}</Link>
                      <span className="text-[13px] text-muted">{h.g.name} · con {h.c.name}</span>
                    </div>
                    {h.placement === 1 ? <span className="rounded-full bg-gold px-2.5 py-1 text-xs font-semibold uppercase tracking-[0.06em] text-bg">Campeón</span>
                      : h.placement === 2 ? <span className="rounded-full border border-silver px-2.5 py-1 text-xs font-semibold uppercase tracking-[0.06em] text-silver">Finalista</span>
                      : <span className="text-[13px] font-semibold text-muted">{h.placement ? placementLabel(h.placement) : "En juego"}</span>}
                  </li>
                ))}
                {!history.length && <li className="px-5 py-4 text-muted">Todavía no ha jugado ningún torneo.</li>}
              </ul>
            </Card>
          </section>
          {!minor && (
            <section aria-labelledby="clubes" className="flex min-w-0 flex-[1_1_340px] flex-col gap-4">
              <SectionTitle id="clubes" size="md">Clubes</SectionTitle>
              <Card>
                <ol className="m-0 list-none p-0">
                  {memberships.map((m, i) => (
                    <li key={m.m.id} className={`flex items-center gap-3.5 px-5 py-4 ${i ? "border-t border-line" : ""}`}>
                      <ClubBadge slug={m.c.slug} tag={m.c.tag} size={40} />
                      <div className="flex flex-col">
                        <Link href={`/clubes/${m.c.slug}`} className="text-[17px] font-semibold no-underline hover:underline">{m.c.name}</Link>
                        <span className="text-[13px] text-muted">{m.g.name} · {m.m.leftAt ? `${fmtDate(m.m.joinedAt, { month: "short", year: "numeric" })} – ${fmtDate(m.m.leftAt, { month: "short", year: "numeric" })}` : `Desde ${fmtDate(m.m.joinedAt, { month: "long", year: "numeric" })} · actual`}</span>
                      </div>
                    </li>
                  ))}
                </ol>
              </Card>
            </section>
          )}
        </div>
      </Container>
    </Shell>
  );
}


