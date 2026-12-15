import {championsLayout} from "@/lib/champions-format";
import { ChampionsStandings } from "@/components/champions-standings";
import { attendance } from "@/app/equipo/actions";
import { Flash } from "@/components/flash";
import "./check-in.css";
import {renderRosterRule,rosterDescription} from "@/lib/roster-policy";
import {EditionPrizes} from "@/components/edition-prizes";
import {pageMeta,publicOrigin} from "@/lib/seo";
import {Broadcasts} from "@/components/broadcasts";
import {formatNames,stageNames,leagueTable} from "@/lib/weekly";
import { PerformanceTable } from "@/components/performance-table";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  CalendarDays,
  GitFork,
  UsersRound,
  Trophy,
  Timer,
  MessageCircle,
  Activity,
  Flag,
  BookOpen,
} from "lucide-react";
import { and, eq, isNull } from "drizzle-orm";
import { roomAccess } from "@/lib/room-access";
import { getDb } from "@/db";
import { players,clubMembers } from "@/db/schema";
import { activeSponsors,gameBySlug, tournamentBySlug } from "@/lib/queries";
import { latestSheets, resultOrigin } from "@/lib/map-sheets";
import { playerRooms } from "@/lib/match-chat";
import { placementLabel } from "@/lib/format";
import { isCreatorDemo } from "@/lib/creator-demo";
import { Bracket } from "@/components/competition";
import { ClubBadge, StatusPill } from "@/components/ui";
import { LocalTime } from "@/components/local-time";

import { TournamentEntrants } from "@/components/tournament-entrants";
import { LegacyTournamentAnchor } from "@/components/tournament-anchor";

const views = [
  ["informacion", "Información", BookOpen],
  ["participantes", "Participantes", UsersRound],
  ["estadisticas", "Estadísticas", Activity],
  ["cuadro", "Cuadro", GitFork],
] as const;
export async function generateMetadata({params}:{params:Promise<{game:string;slug:string;}>}){const {game,slug}=await params,g=await gameBySlug(game);if(!g)return {};const data=await tournamentBySlug(g.id,slug);return data&&data.t.status!=="draft"?pageMeta(data.t.name,"Sigue los participantes, el cuadro y las estadísticas de "+data.t.name+" de "+g.name+".","/"+game+"/torneos/"+slug):{};}
export default async function Torneo({
  params,
  searchParams,
}: {
  params: Promise<{ game: string; slug: string }>;
  searchParams: Promise<{ vista?: string; partido?:string; ok?:string; error?:string }>;
}) {
  const p = await params,
    g = await gameBySlug(p.game);
  if (!g || !g.visible) notFound();
  const data = await tournamentBySlug(g.id, p.slug);
  if (!data || data.t.status === "draft") notFound();
  const { t, ms, regs, placements, rule } = data,
    {vista:requested,partido,ok,error} = await searchParams;
  const view = views.find(([v]) => v === requested)?.[0] ?? "informacion";
  const base = "/" + g.slug + "/torneos/" + t.slug;
  const db = getDb(),
    access = await roomAccess();
  const partners=await activeSponsors(g.slug+"/"+t.slug);
  const [member]=typeof access?.actor==="number"?await db.select().from(clubMembers).where(and(eq(clubMembers.playerId,access.actor),eq(clubMembers.gameId,g.id),isNull(clubMembers.leftAt))):[];
  const entry=regs.find(e=>e.c.id===member?.clubId);
  const [creator] = t.creatorId
    ? await db
        .select({ nick: players.nick })
        .from(players)
        .where(eq(players.userId, t.creatorId))
    : [];
  const rooms = access
    ? await playerRooms(db, access.actor, { tournament: t.id })
    : [];
  const series = ms.filter((r) => r.m.status === "official" && r.a && r.b);
  const actas =
    view === "estadisticas"
      ? await latestSheets(
          db,
          series.map((r) => r.m.id),
        )
      : [];
  const final =
    t.status === "finished" ? series.find((r) => t.format==="single"?!r.m.nextMatchId:r.m.stage==="final") : undefined;
  const winner =
    final && (final.m.winnerRegId === final.m.regAId ? final.a : final.b);
  const open =
    t.status === "registration" &&
    t.registrationClosesAt > new Date() &&
    regs.length < t.slots;
  const stage = ["registration", "checkin", "live", "finished"].indexOf(
    t.status,
  );
  const stages = [
    ["Inscripción", t.registrationClosesAt],
    ["Check-in", t.checkinClosesAt],
    ["Competición", t.startsAt],
  ] as const;
  const chat = rooms.find((r) => r.status !== "official");
  return (
    <article className="event-hub">
      {publicOrigin()&&<script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify({"@context":"https://schema.org","@type":"SportsEvent",name:t.name,sport:g.name,startDate:t.startsAt.toISOString(),url:publicOrigin()+base,organizer:{"@type":"Organization",name:creator?.nick??"FASE1"}}).replace(/</g,"\\u003c")}}/>}
      <LegacyTournamentAnchor />
      <header
        className={
          "tournament-cover hub-cover" + (t.creatorId ? " creator-cover" : "")
        }
      >
        <div className="tournament-copy">
          <Link className="hub-back" href={"/" + g.slug + "/torneos"}>
            ← Torneos de {g.name}
          </Link>
          <div className="hub-kicker">
            <StatusPill status={t.status} />
            <span>
              {creator ? "Copa de creador" : "Circuito FASE1"} · {g.short}
            </span>
          </div>
          <h1>{t.name}</h1>
          <div className="hub-facts">
            <span>
              <CalendarDays />
              <LocalTime iso={t.startsAt.toISOString()} mode="datetime" />
            </span>
            <span>
              <GitFork />
              {formatNames[t.format]} · {t.format==="champions"?"Liga BO1 / eliminatorias ":""}BO{t.bestOf}
            </span>
            <span>
              <UsersRound />
              {regs.length} / {t.slots} clubes
            </span>
          </div>
          <div className="arena-actions">
            {entry && (t.status==="registration"||t.status==="checkin") ? <Link className="cta" href={t.status==="checkin"?base+"#check-in":"/equipo#inscripcion-"+entry.r.id}>{member?.role!=="captain"?"Ver convocatoria":entry.r.status==="checked_in"?"Ver asistencia confirmada":t.status==="checkin"?"Revisar check-in":"Mi inscripción"} ↗</Link> : open ? (
              <Link className="cta" href={"/cuenta/inscribir/" + t.id}>
                Inscribir mi equipo ↗
              </Link>
             ) : t.status==="registration" && regs.length>=t.slots ? (
              <Link className="cta" href={"/"+g.slug+"/torneos"}>Plazas completas · Ver otros torneos ↗</Link>
            ) : (
              <Link className="cta" href={base + "?vista=cuadro#edicion"}>
                Ver cuadro ↗
              </Link>
            )}
            {chat ? (
              <Link className="ghost" href={"/partidos/" + chat.id + "#chat"}>
                <MessageCircle size={16} /> Chat con el rival
              </Link>
            ) : open ? (
              <Link href="/clubes" className="ghost">
                Solicitar acceso al circuito
              </Link>
            ) : null}
          </div>
        </div>
        <aside className="edition-desk"><small>MESA DE COMPETICIÓN</small><h2>{t.status==="finished"?"Resultado final":t.status==="live"?"Competición en curso":t.status==="checkin"?"Control de asistencia":"Acceso al torneo"}</h2>
          {winner&&final?<><strong>{winner.name}</strong><p>{final.a?.tag} {final.m.scoreA} – {final.m.scoreB} {final.b?.tag}</p></>:<><strong>{regs.filter(e=>e.r.status==="checked_in").length} / {regs.length} confirmados</strong><p>{t.status==="live"?"Abre el cuadro para seguir los cruces. Cada capitanía prepara su partido desde la sala.":<><Link className="link" href={base+"#check-in"}>Check-in del torneo</Link> · Cierre · <LocalTime iso={t.checkinClosesAt.toISOString()} mode="datetime"/></>}</p></>}
        </aside>
      </header>
      <Broadcasts tournament={t.id}/>
      <EditionPrizes t={t}/>
      {partners.length>0&&<aside className="edition-partners" aria-label="Patrocinadores de esta edición"><small>{isCreatorDemo()?"Patrocinio de ejemplo":"Patrocinan esta edición"}</small>{partners.map(p=><a key={p.id} href={p.url} rel="sponsored noopener">{p.name} ↗</a>)}</aside>}
      <nav id="edicion" className="hub-nav" aria-label="Secciones del torneo">
        {views.map(([k, label, Icon]) => (
          <Link
            key={k}
            href={base + "?vista=" + k + "#edicion"}
            aria-current={k === view ? "page" : undefined}
          >
            <Icon size={16} />
            {label}
          </Link>
        ))}
      </nav>
      {view === "informacion" && (
        <div className="hub-overview">
          <div className="hub-stack">
            {winner && final && (
              <section className="hub-winner">
                <Trophy />
                <div>
                  <p className="overline">Campeón del torneo</p>
                  <h2>
                    <Link href={"/clubes/" + winner.slug}>{winner.name} ↗</Link>
                  </h2>
                  <p>
                    Final · {final.a?.name} {final.m.scoreA} – {final.m.scoreB}{" "}
                    {final.b?.name}
                  </p>
                </div>
                <ClubBadge slug={winner.slug} tag={winner.tag} size={66} />
              </section>
            )}
            <section className="hub-panel">
              <div className="hub-heading">
                <div>
                  <p className="overline">Calendario de la edición</p>
                  <h2>Estado del torneo</h2>
                </div>
                <Timer />
              </div>
              <ol className="hub-stages">
                {stages.map(([name, date], i) => (
                  <li
                    key={name}
                    data-stage={
                      i === stage ? "active" : i < stage ? "past" : "next"
                    }
                  >
                    <span>
                      {i < stage ? "✓" : String(i + 1).padStart(2, "0")}
                    </span>
                    <h3>{i===1?<a href="#check-in">{name} ↓</a>:name}</h3>
                    <b>
                      {i < stage
                        ? "Completada"
                        : i > stage
                          ? "Próxima"
                          : i === 0 && date < new Date()
                            ? "Plazo cerrado"
                            : i === 1 && date < new Date()
                              ? "Plazo cerrado"
                              : "En curso"}
                    </b>
                    <small>
                      {i < 2 ? "Cierre" : "Inicio"} ·{" "}
                      <LocalTime iso={date.toISOString()} mode="datetime" />
                    </small>
                  </li>
                ))}
              </ol>
              <section id="check-in" className="edition-attendance" aria-label="Check-in del torneo">
                <div><small>CHECK-IN</small><h3>{entry ? entry.c.name : "Asistencia de equipos"}</h3></div>
                <Flash ok={ok} error={error}/>
                {entry?.r.checkedInAt ? <p><strong>✓ Asistencia confirmada</strong> · <LocalTime iso={entry.r.checkedInAt.toISOString()} mode="datetime"/></p>
                  : t.status==="registration" ? <p>Se abrirá al cerrar la inscripción.</p>
                  : t.status!=="checkin" || t.checkinClosesAt < new Date() ? <p>El check-in ha cerrado.</p>
                  : !access ? <Link className="cta" href={"/entrar?next="+encodeURIComponent(base+"#check-in")}>Acceder como capitán</Link>
                  : !entry ? <p>Necesitas una plantilla inscrita en esta edición.</p>
                  : member?.role!=="captain" || entry.c.admission!=="approved" ? <p>Debe confirmar la capitanía de la plantilla admitida.</p>
                  : entry.r.status!=="registered" || !entry.r.rosterFrozenAt ? <p>La convocatoria no está lista para confirmar.</p>
                  : <form action={attendance}><p>Confirma que tu plantilla está lista para competir.</p>
                      <input type="hidden" name="registration" value={entry.r.id}/><input type="hidden" name="origin" value="tournament"/>
                      <button className="cta" name="step" value="checkin">Confirmar asistencia</button></form>}
              </section>
            </section>
            <section className="hub-panel">
              <p className="overline">Bases de competición</p>
              <h2>Reglamento de la edición</h2>
              {["valorant","league-of-legends"].includes(g.slug) && <p>FASE1 organiza esta competición de forma independiente. Riot Games no organiza ni patrocina esta edición.</p>}
              <p>Prevalece la normativa general del circuito. Organización resuelve los conflictos y, tras estudiar el caso, puede modificar las bases o autorizar una excepción expresa.</p>
              <p>Convocatoria: {rosterDescription(t.benchLimit)}. {g.slug==="counter-strike-2" && "Se puede designar además un coach en cada partido."}</p>
              {rule ? (
                <>
                  <small>Versión {rule.version} · <Link className="link" href={"/"+g.slug+"/normativa"}>Normativa del circuito</Link></small>
                  {rule.sections.map((s, i) => (
                    <div className="rule-block" key={i}>
                      <h3>{s.title}</h3>
                      <p>{renderRosterRule(s.body,t.benchLimit)}</p>
                    </div>
                  ))}
                </>
              ) : (
                <Link className="link" href={"/"+g.slug+"/normativa"}>
                  Consultar la normativa general ↗
                </Link>
              )}
            </section>
          </div>
          <aside className="hub-stack">
            <section className="hub-panel">
              <p className="overline">Ficha técnica</p>
              <h2>La competición</h2>
              <dl className="hub-spec">
                {[
                  ["Juego", g.name],
                  ["Organiza", creator?.nick ?? "FASE1"],
                  ["Formato", formatNames[t.format]],
                  ["Serie", "Al mejor de " + t.bestOf],
                  ["Plazas", t.slots + " clubes"],
                  ["Premio", "Trofeo del torneo"],
                ].map(([k, v]) => (
                  <div key={k}>
                    <dt>{k}</dt>
                    <dd>{v}</dd>
                  </div>
                ))}
              </dl>
            </section>
            <section className="hub-panel hub-entry">
              <Flag />
              <h2>Requisitos de entrada</h2>
              <p>
                Club admitido en FASE1 y cinco titulares del circuito. El
                capitán inscribe al equipo y confirma el check-in.
              </p>
              <Link className="link" href="/clubes">
                Acceso de clubes ↗
              </Link>
            </section>
          </aside>
        </div>
      )}
      {view === "participantes" && (
        <TournamentEntrants
          teams={regs.map(({ r, c }) => ({
            id: r.id,
            name: c.name,
            tag: c.tag,
            slug: c.slug,
            status: r.status,
            placement: placements.has(r.id)
              ? placementLabel(placements.get(r.id)!)
              : "",
          }))}
        />
      )}
      {view === "estadisticas" && (
        <div className="hub-stack">
          {" "}
          {series.length > 0 && (
            <section className="event-numbers">
              <h2>El torneo en cifras</h2>
              <dl>
                {[
                  ["Clubes", regs.length],
                  ["Series jugadas", series.length],
                  [
                    g.slug === "league-of-legends"
                      ? "Partidas jugadas"
                      : "Mapas jugados",
                    series.reduce(
                      (sum, x) => sum + (x.m.scoreA ?? 0) + (x.m.scoreB ?? 0),
                      0,
                    ),
                  ],
                ].map(([k, v]) => (
                  <div key={k}>
                    <dt>{k}</dt>
                    <dd>{v}</dd>
                  </div>
                ))}
              </dl>
              <Link href={"/" + g.slug + "/estadisticas"} className="link">
                Estadísticas de {g.name} ↗
              </Link>
            </section>
          )}
          {series.length > 0 && (
            <section className="op-card">
              <h2>Actas de las series</h2>
              {series.map((r) => {
                const act = actas.find((h) => h.matchId === r.m.id);
                if (!act) return null;
                return (
                  <details key={act.id} id={"acta-"+r.m.id} open={String(r.m.id)===partido}>
                    <summary>
                      {r.a?.name} {act.scoreA} – {act.scoreB} {r.b?.name}
                    </summary>
                    <p>
                      Origen del marcador ·{" "}
                      {resultOrigin(act.reason, act.actorId)}
                    </p>
                    {act.mapSheet?.map((m) => (
                      <p key={m.name}>
                        {m.name} ·{" "}
                        {m.pick === "decider"
                          ? "Desempate"
                          : "Elige " +
                            (m.pick === "A" ? r.a?.name : r.b?.name)}{" "}
                        · Gana {m.winner === "A" ? r.a?.name : r.b?.name}
                      </p>
                    ))}
                  </details>
                );
              })}
            </section>
          )}
          {t.seasonId&&<Link className="link" href={"/"+g.slug+"/clasificacion?temporada="+t.seasonId}>Ver clasificación de esta temporada ↗</Link>}
          {series.length > 0 && <PerformanceTable gameId={g.id} tournamentId={t.id} />}
          {!series.length && (
            <section className="hub-panel">
              <Activity />
              <h2>Estadísticas del torneo</h2>
              <p>
                Los resultados y las actas aparecerán tras la primera serie
                oficial.
              </p>
            </section>
          )}
        </div>
      )}
      {view === "cuadro" && (
        <section className="hub-panel hub-bracket">
          <div className="hub-heading">
            <div>
              <p className="overline">{formatNames[t.format]} · BO{t.bestOf}</p>
              <h2 id="cuadro">Cuadro</h2>
            </div>
            <GitFork />
          </div>
          {t.format!=="single"?<div className={t.format==="champions"?"weekly-board champions-board":"weekly-board"}>
          {t.format==="groups"&&<div className="hub-panel"><h3>Clasificación del grupo</h3><p>Victorias, diferencia de mapas y semilla inicial desempatan por ese orden.</p>{leagueTable(ms.map(r=>r.m),[...regs].sort((a,b)=>(a.r.seed ?? 0)-(b.r.seed ?? 0)).map(r=>r.r.id)).map((r,i)=><p key={r.reg}>{i+1}. {regs.find(x=>x.r.id===r.reg)?.c.name} · {r.wins} V / {r.losses} D · {r.diff>0?"+":""}{r.diff} mapas</p>)}</div>}
          {t.format==="champions" && <ChampionsStandings slots={t.slots} cs2={g.slug==="counter-strike-2"} regs={regs} rows={ms.map(x=>x.m)}/>}
          {(t.format==="champions"?Array.from({length:championsLayout(t.slots).weeks},(_,i)=>i+1):[1,2,3,4]).map(round=><section key={round} id={"ronda-"+round} data-phase={round>4?"playoff":"liga"}><h3>{t.format==="champions"?(round<5?"Jornada "+round:stageNames[championsLayout(t.slots).stages[round-5]]):"Semana "+round}</h3>{ms.filter(x=>x.m.round===round).map(({m,a,b})=><article key={m.id}><small>{stageNames[m.stage]}{t.format==="champions" && " · BO"+m.bestOf}</small><div className="series-teams">{[[a,m.scoreA],[b,m.scoreB]].map(([team,score],i)=>{const club=team as typeof a;return <div key={i}><ClubBadge size={25} tag={club?.tag??"?"} slug={club?.slug}/><b>{club?.name??"Por decidir"}</b><strong>{typeof score==="number"?score:"–"}</strong></div>})}</div>{m.stage==="league" && m.roundsA!==null && m.roundsB!==null && <small>Rondas · {m.roundsA}–{m.roundsB}</small>}<span>{m.scheduledAt&&<LocalTime iso={m.scheduledAt.toISOString()} mode="datetime"/>}</span><Link className="bracket-open" prefetch={false} href={"/partidos/"+m.id}>Ver encuentro ↗</Link>{rooms.some(r=>r.id===m.id)&&<Link href={"/partidos/"+m.id + "#chat"}>Abrir sala ↗</Link>}{m.status==="official"&&<Link href={base+"?vista=estadisticas&partido="+m.id+"#acta-"+m.id}>Ver acta ↗</Link>}</article>)}</section>)}</div>:<Bracket base={base} staff={!!access?.staff} rows={ms} rooms={rooms.map((r) => r.id)} />}
        </section>
      )}

      {isCreatorDemo() && (
        <Link className="link" href="/demo/creadores">
          Recorrido de la demo ↗
        </Link>
      )}
    </article>
  );
}
