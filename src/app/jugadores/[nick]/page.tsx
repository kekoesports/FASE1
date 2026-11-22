import {pageMeta} from "@/lib/seo";
import {eq} from "drizzle-orm";
import {players} from "@/db/schema";
import {balance} from "@/lib/kekos";import {getDb} from "@/db";
import { PlayerPortrait } from "@/components/player-portrait";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Shell } from "@/components/shell";
import { Container, SectionTitle, Card, ClubBadge, Trophy, Eyebrow } from "@/components/ui";
import { playerProfile } from "@/lib/queries";
import { profileFixtures } from "@/lib/queries";
import { ProfileFixtures } from "@/components/profile-fixtures";
import { currentUser } from "@/lib/auth";
import { playerRooms } from "@/lib/match-chat";
import { accountNames, publicAccounts } from "@/lib/player-identity";
import { fmtDate, placementLabel } from "@/lib/format";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ nick: string }> }) {
  const {nick}=await params;
  const [p]=await getDb().select({minor:players.isMinor}).from(players).where(eq(players.nick,nick));
  return (!p||p.minor)?{title:nick,robots:{index:false,follow:false}}:pageMeta(nick,"Trayectoria competitiva, torneos y palmarés de "+nick+" en FASE1.","/jugadores/"+encodeURIComponent(nick));
}

export default async function Perfil({ params }: { params: Promise<{ nick: string }> }) {
  const data = await playerProfile((await params).nick);
  if (!data) notFound();
  const { player, game, memberships, trophies, history, season } = data;
  const owner=(await currentUser())?.player?.id===player.id;
  const rooms=owner?await playerRooms(getDb(),player.id):[];
  const captainRooms=rooms.filter(r=>memberships.some(({m})=>!m.leftAt && m.role==="captain" && m.gameId===r.gameId && m.clubId===(r.ownReg===r.regA?r.clubA:r.ownReg===r.regB?r.clubB:0)));
  const [honors,accounts,fixtures]=await Promise.all([
    !player.isMinor||owner?balance(getDb(),{kind:"player",id:player.id}):null,
    player.isMinor?[]:publicAccounts(getDb(),player.id),
    !player.isMinor||owner?profileFixtures({player:player.id,extra:rooms.map(r=>r.id)}):[],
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
          {owner&&<nav className="profile-tools"><Link href="/cuenta">Mi cuenta privada</Link><Link href="/cuenta/conexiones">Cuentas conectadas</Link>{memberships.some(({m})=>!m.leftAt&&m.role==="captain")&&<Link href="/equipo">Gestionar equipo</Link>}</nav>}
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
        {!minor&&<section className="identity-strip"><h2>Cuentas conectadas</h2>{accounts.length?accounts.map(l=>{
          const href=!l.demo && l.provider==="twitter"?"https://x.com/"+l.label.replace(/^@/,""):
            !l.demo && l.provider==="steam" && /\d{17}$/.test(l.label)?"https://steamcommunity.com/profiles/"+l.label.slice(-17):null;
          return <div key={l.provider}><small>{accountNames[l.provider]} · {l.demo?"Ejemplo":"Verificada"}</small>
            {href?<a className="link" href={href} rel="me noreferrer">{l.label} ↗</a>:<strong>{l.label}</strong>}</div>;
        }):<p>Sin identificadores públicos.</p>}</section>}
        {honors&&honors.badges.length>0&&<section className="feature-copy"><h2>Insignias del circuito</h2>{honors.badges.map(b=><span className="rank-movement" key={b}>{b} </span>)}</section>}
        <section aria-labelledby="vitrina" className="flex flex-col gap-6">
          <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2">
            <SectionTitle id="vitrina">Vitrina</SectionTitle>
            <span className="text-[15px] text-muted">Se concede sola cuando el resultado de la final es oficial</span>
          </div>
          <div className="flex flex-col rounded-[20px] border border-line bg-gradient-to-b from-surface to-bg-raised px-8 pt-8">
            <ul className="m-0 grid list-none items-end gap-6 p-0 [grid-template-columns:repeat(auto-fit,minmax(min(200px,100%),1fr))]">
              {trophies.map((t) => {
                const where = t.t?.name ?? t.s?.name ?? "";
                const date = t.t?.startsAt ?? t.tr.awardedAt;
                const kind = t.tt.tier === "gold" ? "Campeón" : t.tt.tier === "silver" ? "Finalista" : "Campeón de temporada";
                return (
                  <li key={t.tr.id} className="flex flex-col items-center gap-3.5 pb-7 text-center">
                    <Trophy tier={t.tt.tier} size={t.tt.tier === "season" ? 140 : t.tt.tier === "gold" ? 120 : 104} label={`Trofeo de ${kind.toLowerCase()}, ${where}`} />
                    <div className="flex flex-col gap-1">
                      <span className={`font-mono text-xs font-semibold uppercase tracking-[0.1em] ${t.tt.tier === "silver" ? "text-silver" : "text-gold"}`}>{kind}</span>
                      <span className="text-[19px] font-extrabold">{where}</span>
                      <span className="text-sm text-muted">{t.g?.name} · {fmtDate(date)} · con {t.c.name}</span>
                    </div>
                  </li>
                );
              })}
              {season && !hasSeasonTrophy && (
                <li className="flex flex-col items-center gap-3.5 pb-7 text-center">
                  <Trophy tier="season" size={140} locked label="Trofeo de temporada, todavía sin conseguir" />
                  <div className="flex flex-col gap-1">
                    <span className="font-mono text-xs font-semibold uppercase tracking-[0.1em] text-muted">Por conseguir</span>
                    <span className="text-[19px] font-extrabold">Campeón de la {season.name.toLowerCase()}</span>
                    <span className="text-sm text-muted">{season.finalsAt ? `Se decide el ${fmtDate(season.finalsAt, { day: "numeric", month: "long" })}` : "Se decide en las finales"}</span>
                  </div>
                </li>
              )}
            </ul>
            <div aria-hidden className="-mx-8 h-3.5 rounded-b-[20px] bg-line" />
          </div>
          {!trophies.length && <p className="m-0 text-muted">Todavía no hay trofeos en esta vitrina.</p>}
        </section>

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
