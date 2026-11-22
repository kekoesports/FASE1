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
export default async function Torneo({
  params,
  searchParams,
}: {
  params: Promise<{ game: string; slug: string }>;
  searchParams: Promise<{ vista?: string; partido?:string }>;
}) {
  const p = await params,
    g = await gameBySlug(p.game);
  if (!g || !g.visible) notFound();
  const data = await tournamentBySlug(g.id, p.slug);
  if (!data || data.t.status === "draft") notFound();
  const { t, ms, regs, placements, rule } = data,
    {vista:requested,partido} = await searchParams;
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
    t.status === "finished" ? series.find((r) => !r.m.nextMatchId) : undefined;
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
              Eliminación directa · BO{t.bestOf}
            </span>
            <span>
              <UsersRound />
              {regs.length} / {t.slots} clubes
            </span>
          </div>
          <div className="arena-actions">
            {entry && (t.status==="registration"||t.status==="checkin") ? <Link className="cta" href={"/equipo#inscripcion-"+entry.r.id}>{member?.role!=="captain"?"Ver convocatoria":entry.r.status==="checked_in"?"Ver asistencia confirmada":t.status==="checkin"?"Revisar check-in":"Mi inscripción"} ↗</Link> : open ? (
              <Link className="cta" href={"/cuenta/inscribir/" + t.id}>
                Inscribir mi equipo ↗
              </Link>
            ) : (
              <Link className="cta" href={base + "?vista=cuadro#edicion"}>
                Ver cuadro ↗
              </Link>
            )}
            {chat ? (
              <Link className="ghost" href={"/cuenta/partidos/" + chat.id}>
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
          {winner&&final?<><strong>{winner.name}</strong><p>{final.a?.tag} {final.m.scoreA} – {final.m.scoreB} {final.b?.tag}</p></>:<><strong>{regs.filter(e=>e.r.status==="checked_in").length} / {regs.length} confirmados</strong><p>La capitanía confirma su quinteto en Mi equipo. Cierre · <LocalTime iso={t.checkinClosesAt.toISOString()} mode="datetime"/></p></>}
        </aside>
      </header>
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
                    <h3>{name}</h3>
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
            </section>
            <section className="hub-panel">
              <p className="overline">Bases de competición</p>
              <h2>Reglamento de la edición</h2>
              {rule ? (
                <>
                  <small>Versión {rule.version}</small>
                  {rule.sections.map((s, i) => (
                    <div className="rule-block" key={i}>
                      <h3>{s.title}</h3>
                      <p>{s.body}</p>
                    </div>
                  ))}
                </>
              ) : (
                <Link className="link" href="/normativa-general">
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
                  ["Formato", "Eliminación directa"],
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
              <p className="overline">Eliminación directa · BO{t.bestOf}</p>
              <h2 id="cuadro">Cuadro</h2>
            </div>
            <GitFork />
          </div>
          <Bracket base={base} staff={!!access?.staff} rows={ms} rooms={rooms.map((r) => r.id)} />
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
