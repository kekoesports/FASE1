import { playerRooms } from "@/lib/match-chat";
import Link from "next/link";
import { and, eq, inArray, isNull, or } from "drizzle-orm";
import { Shell } from "@/components/shell";
import { Container, SectionTitle, Card, StatusPill, Eyebrow } from "@/components/ui";
import { Flash } from "@/components/flash";
import { LocalTime } from "@/components/local-time";
import { matchStatusKey } from "@/components/competition";
import { getDb } from "@/db";
import { clubMembers, clubs, games, matches, resultProposals, registrations, disputes, tournaments, seasons } from "@/db/schema";
import { requireUser } from "@/lib/guard";
import { matchesWithClubs, playerNotifications } from "@/lib/queries";
import { reportAction, confirmAction, disputeAction } from "./actions";

export const dynamic = "force-dynamic";
export const metadata = { title: "Mi cuenta" };

export default async function Cuenta({ searchParams }: { searchParams: Promise<{ ok?: string; error?: string }> }) {
  const sp = await searchParams;
  const u = await requireUser();
  const db = getDb();
  const p = u.player;
  const rooms = p ? await playerRooms(db,p.id) : [];
  const memberships = p ? await db.select({ m: clubMembers, c: clubs, g: games }).from(clubMembers)
    .innerJoin(clubs, eq(clubs.id, clubMembers.clubId)).innerJoin(games, eq(games.id, clubMembers.gameId))
    .where(and(eq(clubMembers.playerId, p.id), isNull(clubMembers.leftAt))) : [];
  const teams=memberships.map(({m})=>and(eq(registrations.clubId,m.clubId),eq(tournaments.gameId,m.gameId)));
  const regIds=teams.length?(await db.select({id:registrations.id}).from(registrations)
    .innerJoin(tournaments,eq(tournaments.id,registrations.tournamentId)).where(or(...teams))).map(r=>r.id):[];
  const upcoming = regIds.length ? await matchesWithClubs(and(inArray(matches.status, ["scheduled", "live", "review"]), or(inArray(matches.regAId, regIds), inArray(matches.regBId, regIds)))) : [];
  const proposals = upcoming.length ? await db.select().from(resultProposals).where(and(inArray(resultProposals.matchId, upcoming.map((r) => r.m.id)), eq(resultProposals.status, "pending"))) : [];
  const completed=regIds.length?await matchesWithClubs(and(eq(matches.status,"official"),or(inArray(matches.regAId,regIds),inArray(matches.regBId,regIds)))):[];
  const cases=regIds.length?await db.select({d:disputes,t:tournaments}).from(disputes).innerJoin(matches,eq(matches.id,disputes.matchId))
    .innerJoin(tournaments,eq(tournaments.id,matches.tournamentId)).where(or(inArray(matches.regAId,regIds),inArray(matches.regBId,regIds))):[];
  const closed=new Set((await db.select().from(seasons)).filter(s=>s.closedAt).map(s=>s.id));
  const notes = p ? await playerNotifications(p.id) : [];
  const field = "min-h-11 w-16 rounded-lg border border-line bg-surface-2 px-2 text-center font-mono text-ink";

  return (
    <Shell>
      <Container className="flex flex-col gap-8 py-14"><Link href="/cuenta/kekos" className="link">Mis Kekos y recompensas ↗</Link>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="flex flex-col gap-2"><Eyebrow>{u.email}</Eyebrow><SectionTitle as="h1">{p ? p.nick : "Mi cuenta"}</SectionTitle></div>
          <div className="flex items-center gap-4">
            {p && <Link className="link" href="/cuenta/conexiones">Cuentas de juego</Link>}
            {p && <Link href={`/jugadores/${encodeURIComponent(p.nick)}`} className="link">Ver mi perfil público</Link>}
            <form action="/salir" method="post"><button className="min-h-11 rounded-lg border border-line px-4 font-semibold">Salir</button></form>
          </div>
        </div>
        <Link className="cta self-start" href="/equipo">Gestionar mi equipo e inscripciones ↗</Link>
        {rooms.length>0&&<section className="hub-panel"><p className="overline">Mis conversaciones</p><h2>Salas de partido</h2><ul className="room-index">{rooms.map(r=><li key={r.id}><Link href={"/partidos/"+r.id + "#chat"}><span><b>{r.a} vs {r.b}</b><small>{r.tournament} · Ronda {r.round}</small></span><strong>{r.status==="official"?"Historial":"Abrir chat"} ↗</strong></Link></li>)}</ul></section>}
        <Flash ok={sp.ok} error={sp.error} />

        <section aria-labelledby="partido" className="flex flex-col gap-4">
          <h2 id="partido" className="m-0 text-2xl font-extrabold uppercase">Mi próximo partido</h2>
          {!upcoming.length && <p className="m-0 text-muted">No tienes partidos pendientes.</p>}
          {upcoming.map((r) => {
            const mine = memberships.find((m) => m.g.id === r.t.gameId && (m.c.id === r.a?.id || m.c.id === r.b?.id));
            if (!mine) return null;
            const isCaptain = mine.m.role === "captain";
            const myClub = mine.c.id;
            const rivalName = r.a?.id === myClub ? r.b?.name : r.a?.name;
            const ps = proposals.filter((x) => x.matchId === r.m.id);
            const rivalProposal = ps.find((x) => x.submittedByClubId !== myClub);
            const myProposal = ps.find((x) => x.submittedByClubId === myClub);
            const st = matchStatusKey(r.m);
            return (
              <Card key={r.m.id} className={`flex flex-col gap-4 p-6 ${st === "live" && isCaptain && !myProposal ? "border-2 border-warn" : ""}`}>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <span className="text-sm text-muted">{r.t.name} · {r.m.scheduledAt && <LocalTime iso={r.m.scheduledAt.toISOString()} mode="datetime" />}</span>
                  <StatusPill status={st} />
                </div>
                <h3 className="m-0 text-[28px] font-extrabold uppercase leading-tight">{mine.c.name} contra {rivalName ?? "por decidir"}</h3>
                {st === "review" && <p className="m-0 text-warn">Hay una reclamación abierta. Decide el árbitro.</p>}
                {isCaptain && st === "live" && !rivalProposal && !myProposal && (
                  <form action={reportAction} className="flex flex-wrap items-end gap-3">
                    <input type="hidden" name="matchId" value={r.m.id} /><input type="hidden" name="clubId" value={myClub} />
                    <label className="flex flex-col gap-1 text-sm text-muted">{r.a?.name}<input name="scoreA" type="number" min={0} max={3} required className={field} /></label>
                    <label className="flex flex-col gap-1 text-sm text-muted">{r.b?.name}<input name="scoreB" type="number" min={0} max={3} required className={field} /></label>
                    <button className="min-h-11 rounded-lg bg-brand px-5 font-semibold text-on-brand">Enviar resultado</button>
                  </form>
                )}
                {myProposal && !rivalProposal && <p className="m-0 text-muted">Enviaste {myProposal.scoreA}–{myProposal.scoreB}. Esperando a que el rival lo confirme.</p>}
                {isCaptain && rivalProposal && st !== "review" && (
                  <div className="flex flex-col gap-3">
                    <p className="m-0">El rival informa <strong className="tnum font-mono">{r.a?.name} {rivalProposal.scoreA}–{rivalProposal.scoreB} {r.b?.name}</strong>.</p>
                    <div className="flex flex-wrap items-start gap-4">
                      <form action={confirmAction}><input type="hidden" name="proposalId" value={rivalProposal.id} /><input type="hidden" name="clubId" value={myClub} /><button className="min-h-11 rounded-lg bg-brand px-5 font-semibold text-on-brand">Confirmar resultado</button></form>
                      <form action={disputeAction} className="flex flex-[1_1_320px] flex-col gap-2">
                        <input type="hidden" name="matchId" value={r.m.id} /><input type="hidden" name="clubId" value={myClub} />
                        <label htmlFor={`reason-${r.m.id}`} className="text-sm text-muted">Reclamar: explica qué ha pasado</label>
                        <textarea id={`reason-${r.m.id}`} name="reason" rows={2} required minLength={10} className="rounded-lg border border-line bg-surface-2 p-3 text-ink" />
                        <label>Evidencia opcional (enlace o referencia)<input name="evidence" maxLength={2000} className="w-full rounded border border-line bg-surface-2 p-2"/></label>
                        <button className="min-h-11 self-start rounded-lg border border-warn px-5 font-semibold text-warn">Enviar reclamación</button>
                      </form>
                    </div>
                  </div>
                )}
                {!isCaptain && st === "live" && <p className="m-0 text-muted">Tu capitán informa del resultado al terminar.</p>}
              </Card>
            );
          })}
        </section>

        {completed.length>0 && <details className="op-card"><summary>Mis actas oficiales</summary>
          {completed.filter(r=>r.a && r.b).reverse().map(r=>{
            const mine=memberships.find(m=>m.g.id===r.t.gameId && (m.c.id===r.a?.id || m.c.id===r.b?.id));
            if(!mine)return null;
            return <article key={r.m.id}><h3>{r.a?.name} {r.m.scoreA} – {r.m.scoreB} {r.b?.name}</h3><small>{r.t.name}</small>
              {mine.m.role==="captain" && !closed.has(r.t.seasonId??0) && <details><summary>Reclamar acta</summary><form action={disputeAction} className="op-form">
                <input type="hidden" name="matchId" value={r.m.id}/><input type="hidden" name="clubId" value={mine.c.id}/>
                <label>Motivo<textarea name="reason" required minLength={10} maxLength={3000}/></label><label>Evidencia opcional<input name="evidence" maxLength={2000}/></label>
                <button className="cta secondary">Solicitar revisión</button></form></details>}</article>;
          })}</details>}
        {cases.length>0 && <section className="op-card"><h2>Reclamaciones de mi equipo</h2>{cases.map(({d,t})=><article key={d.id}><strong>{t.name} · {d.status==="open"?"En revisión":"Resuelta"}</strong><p>{d.reason}</p>{d.evidence.map((e,i)=><p key={i}>Evidencia: {e}</p>)}{d.resolution && <p>Resolución: {d.resolution}</p>}</article>)}</section>}
        <div className="flex flex-wrap gap-8">
          <section aria-labelledby="avisos" className="flex min-w-0 flex-[999_1_480px] flex-col gap-4">
            <h2 id="avisos" className="m-0 text-2xl font-extrabold uppercase">Avisos</h2>
            <Card><ul className="m-0 list-none p-0">
              {notes.map((n, i) => (
                <li key={n.id} className={`flex flex-col gap-1 px-5 py-4 ${i ? "border-t border-line" : ""}`}>
                  <span className={`font-semibold ${n.kind === "trophy_awarded" ? "text-gold" : ""}`}>{n.title}</span>
                  <span className="text-sm text-muted">{n.body}</span>
                  {n.kind === "checkin_open" && <Link className="link" href={"/equipo#inscripcion-" + n.dedupeKey.split(":").at(-1)}>Ver convocatoria ↗</Link>}
                </li>
              ))}
              {!notes.length && <li className="px-5 py-4 text-muted">Sin avisos.</li>}
            </ul></Card>
          </section>
          <section aria-labelledby="misclubes" className="flex min-w-0 flex-[1_1_320px] flex-col gap-4">
            <h2 id="misclubes" className="m-0 text-2xl font-extrabold uppercase">Mis clubes</h2>
            <Card><ul className="m-0 list-none p-0">
              {memberships.map((m, i) => (
                <li key={m.m.id} className={`flex items-center justify-between gap-3 px-5 py-4 ${i ? "border-t border-line" : ""}`}>
                  <div className="flex flex-col"><Link href={`/clubes/${m.c.slug}`} className="font-semibold no-underline hover:underline">{m.c.name}</Link><span className="text-[13px] text-muted">{m.g.name} · {m.m.role === "captain" ? "Capitán" : "Jugador"}</span></div>
                  {m.m.role === "captain" && <Link href={`/${m.g.slug}/torneos`} className="link text-sm">Inscribir</Link>}
                </li>
              ))}
              {!memberships.length && <li className="px-5 py-4 text-muted">No perteneces a ningún club.</li>}
            </ul></Card>
          </section>
        </div>
      </Container>
    </Shell>
  );
}
