import { AdminPreview } from "@/components/admin-preview";
import {isCreatorDemo} from "@/lib/creator-demo";
import {startDueMatches} from "@/lib/jobs";
import {requirePermission,back} from "@/lib/guard";
import Link from "next/link";
import { saveMapSheet } from "./mapas";
import { latestSheets,resultOrigin } from "@/lib/map-sheets";
import { inArray, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { matches, tournaments, games, resultProposals, clubs } from "@/db/schema";
import { Flash } from "@/components/flash";
import { Card, StatusPill } from "@/components/ui";
import { matchStatusKey } from "@/components/competition";
import { matchesWithClubs, openDisputes } from "@/lib/queries";
import { fmtDateTime } from "@/lib/format";
import { start } from "../torneos/actions";
import { setResult, resolve, hold } from "../actions";

async function processDue(){ "use server"; await requirePermission("matches.result");const n=await startDueMatches(getDb());back("/admin/partidos","ok",n===1?"Se ha iniciado un partido por horario.":n+" partidos iniciados por horario.");}
export default async function Partidos({ searchParams }: { searchParams: Promise<{ ok?: string; error?: string }> }) {
  const sp = await searchParams;
  const disputes = await openDisputes();
  const proposals = disputes.length ? await getDb().select({proposal:resultProposals,club:clubs.name})
    .from(resultProposals).leftJoin(clubs,eq(clubs.id,resultProposals.submittedByClubId))
    .where(inArray(resultProposals.matchId,disputes.map(d=>d.m.id))) : [];
  const rows = await matchesWithClubs(inArray(matches.status, ["scheduled", "live", "review", "pending"]));
  const official=await matchesWithClubs(eq(matches.status,"official"));
  const sheets=new Map((await latestSheets(getDb(),official.map(r=>r.m.id))).map(h=>[h.matchId,h]));
  const gs = await getDb().select({ id: tournaments.id, game: games.name, slug:games.slug }).from(tournaments).innerJoin(games, eq(games.id, tournaments.gameId));
  const f = "min-h-11 w-16 rounded-lg border border-line bg-surface-2 px-2 text-center font-mono text-ink";
  return (
    <>
      <h1 className="m-0 text-4xl font-extrabold uppercase">Partidos y reclamaciones</h1>
      <Flash ok={sp.ok} error={sp.error} />
      <section className="ops-desk"><div><p className="overline">Control de competición</p><h2>Inicio por horario</h2><p>{isCreatorDemo()?"La demo revisa los horarios cada minuto mientras el servidor está abierto.":"El worker comprueba los horarios cada minuto."} Los partidos retenidos para emisión esperan al árbitro. Los ganadores avanzan al confirmarse el resultado.</p><form action={processDue}><button className="cta">Revisar partidos vencidos</button></form></div><dl><div><dt>Programados</dt><dd>{rows.filter(r=>r.m.status==="scheduled"&&!r.m.heldForBroadcast).length}</dd></div><div><dt>Retenidos</dt><dd>{rows.filter(r=>r.m.heldForBroadcast).length}</dd></div><div><dt>En juego</dt><dd>{rows.filter(r=>r.m.status==="live").length}</dd></div></dl></section>
      <details className="op-card" open><summary>Salas de arbitraje · chat y capturas</summary><div className="ops-rooms">{[...rows,...official.slice().reverse()].filter(r=>r.a&&r.b).sort((x,y)=>y.t.id-x.t.id||y.m.id-x.m.id).map(r=><Link key={r.m.id} href={"/partidos/"+r.m.id}><span>{r.t.name} · Ronda {r.m.round}</span><strong>{r.a!.name} vs {r.b!.name} ↗</strong><StatusPill status={matchStatusKey(r.m)}/></Link>)}</div></details>
      <section aria-labelledby="recl" className="flex flex-col gap-3">
        <h2 id="recl" className="m-0 text-2xl font-extrabold uppercase">Reclamaciones abiertas</h2>
        {disputes.map((d) => {
          const row = rows.find((r) => r.m.id === d.m.id);
          return (
            <Card key={d.d.id} className="flex flex-col gap-3 border-warn p-5">
              <span id={"reclamacion-"+d.d.id} className="text-sm text-muted">{d.g.name} · {d.t.name} · {row?.a?.name} contra {row?.b?.name}</span>
              <p className="m-0 text-lg font-semibold">{d.opener.name}: {d.d.reason}</p>
              {proposals.filter(p=>p.proposal.matchId===d.m.id).map(({proposal,club})=><span key={proposal.id}>Marcador presentado por {club??"organización"} · {row?.a?.name} {proposal.scoreA}–{proposal.scoreB} {row?.b?.name}</span>)}
              <Link className="link" href={"/partidos/"+d.m.id}>Revisar sala y marcador presentado ↗</Link><span className="text-sm text-muted">Evidencias: {d.d.evidence.join(", ") || "ninguna"}</span>
              <form action={resolve} className="flex flex-wrap items-end gap-3">
                <input type="hidden" name="disputeId" value={d.d.id} />
                <label className="flex flex-col gap-1 text-sm text-muted">{row?.a?.name}<input name="scoreA" type="number" min={0} required className={f} /></label>
                <label className="flex flex-col gap-1 text-sm text-muted">{row?.b?.name}<input name="scoreB" type="number" min={0} required className={f} /></label>
                <label className="flex flex-[1_1_280px] flex-col gap-1 text-sm text-muted">Resolución motivada<input name="resolution" required minLength={10} className="min-h-11 rounded-lg border border-line bg-surface-2 px-3 text-ink" /></label>
                {row?.a && row.b && <AdminPreview kind="score" teams={[row.a.name,row.b.name]} bestOf={row.m.bestOf} />}
                <button className="min-h-11 rounded-lg bg-brand px-5 font-semibold text-on-brand">Resolver y firmar</button>
              </form>
            </Card>
          );
        })}
        {!disputes.length && <p className="m-0 text-muted">No hay reclamaciones abiertas.</p>}
      </section>
      <section aria-labelledby="pend" className="flex flex-col gap-3">
        <h2 id="pend" className="m-0 text-2xl font-extrabold uppercase">Partidos abiertos</h2>
        <Card className="p-0">
          {rows.filter((r) => r.m.status !== "review").map((r) => (
            <div key={r.m.id} className="flex flex-wrap items-center gap-4 border-b border-line px-5 py-4 last:border-0">
              <div className="flex min-w-0 flex-[1_1_280px] flex-col">
                <span className="text-sm text-muted">{gs.find((g) => g.id === r.t.id)?.game} · {r.t.name} · {r.m.scheduledAt ? fmtDateTime(r.m.scheduledAt) : ""}</span>
                <span className="font-semibold">{r.a?.name ?? "Por decidir"} – {r.b?.name ?? "Por decidir"}</span>
              </div>
              <StatusPill status={matchStatusKey(r.m)} />
              {r.m.status==="scheduled" && !r.m.heldForBroadcast && <form action={start}><input type="hidden" name="id" value={r.m.id}/><button className="cta">Iniciar partido</button></form>}
              {r.a && r.b && (
                <form action={setResult} className="flex flex-wrap items-end gap-2">
                  <input type="hidden" name="matchId" value={r.m.id} />
                  <input name="scoreA" type="number" min={0} required aria-label={`Mapas de ${r.a.name}`} className={f} />
                  <input name="scoreB" type="number" min={0} required aria-label={`Mapas de ${r.b.name}`} className={f} />
                  <AdminPreview kind="score" teams={[r.a.name,r.b.name]} bestOf={r.m.bestOf} />
                  <button className="min-h-11 rounded-lg border border-line px-3 text-sm font-semibold">Firmar acta</button>
                </form>
              )}
              {r.m.status !== "live" && (
                <form action={hold}><input type="hidden" name="matchId" value={r.m.id} /><input type="hidden" name="held" value={r.m.heldForBroadcast ? "0" : "1"} />
                  <button className="min-h-11 rounded-lg border border-dashed border-muted px-3 text-sm font-semibold">{r.m.heldForBroadcast ? "Liberar emisión" : "Retener para emisión"}</button>
                </form>
              )}
            </div>
          ))}
        </Card>
      </section>
      <details className="op-card"><summary>Rendimiento individual · K / D / A</summary>{official.filter(r=>r.a&&r.b).map(r=><p key={r.m.id}><Link className="link" href={"/admin/partidos/"+r.m.id+"/rendimiento"}>{r.t.name} · {r.a?.name} vs {r.b?.name} ↗</Link></p>)}</details>
      <details className="op-card"><summary>Actas oficiales y correcciones</summary>
        {official.filter(r=>r.a && r.b).reverse().map(r=><form className="op-form" key={r.m.id} action={setResult}>
          <h2>{r.t.name} · {r.a?.name} – {r.b?.name}</h2><Link className="link" href={"/admin/partidos/"+r.m.id+"/acta"}>Revisar acta y capturas ↗</Link><input type="hidden" name="matchId" value={r.m.id}/>
          <label>{r.a?.name}<input type="number" min={0} name="scoreA" defaultValue={r.m.scoreA??0} required/></label>
          <label>{r.b?.name}<input type="number" min={0} name="scoreB" defaultValue={r.m.scoreB??0} required/></label>
          <label>Motivo de corrección<input name="reason" minLength={10} required/></label><AdminPreview kind="score" teams={[r.a!.name,r.b!.name]} bestOf={r.m.bestOf} /><button className="cta secondary">Corregir acta</button></form>)}
      </details>
      <details className="op-card"><summary>Detalle de mapas · CS2 y VALORANT</summary>{official.filter(r=>r.a&&r.b&&["counter-strike-2","valorant"].includes(gs.find(g=>g.id===r.t.id)?.slug??"")).map(r=>{
        const h=sheets.get(r.m.id);if(!h)return null;
        return <form action={saveMapSheet} className="op-form" key={h.id}><h2>{r.t.name} · {r.a?.name} {h.scoreA} – {h.scoreB} {r.b?.name}</h2><p>{resultOrigin(h.reason,h.actorId)}</p><input type="hidden" name="match" value={r.m.id}/><input type="hidden" name="version" value={h.id}/>
        {Array.from({length:h.scoreA+h.scoreB},(_,i)=><fieldset key={i}><legend>Mapa {i+1}</legend><label>Nombre del mapa<input name="map" maxLength={40} required defaultValue={h.mapSheet?.[i]?.name}/></label><label>Elección<select name="pick" required defaultValue={h.mapSheet?.[i]?.pick??""}><option value="">Selecciona</option><option value="A">{r.a?.name}</option><option value="B">{r.b?.name}</option><option value="decider">Desempate</option></select></label><label>Ganador<select name="winner" required defaultValue={h.mapSheet?.[i]?.winner??""}><option value="">Selecciona</option><option value="A">{r.a?.name}</option><option value="B">{r.b?.name}</option></select></label>{gs.find(g=>g.id===r.t.id)?.slug==="counter-strike-2" && (["A","B"] as const).map((side,j)=><label key={side}>Rondas · {side==="A"?r.a?.name:r.b?.name}<input type="number" min={0} max={999} name={"rounds"+side} defaultValue={h.mapSheet?.[i]?.rounds?.[j]}/></label>)}</fieldset>)}
        <button className="cta">Guardar acta de mapas</button></form>})}</details>
    </>
  );
}

export const metadata={title:"Partidos y reclamaciones · Panel"};
