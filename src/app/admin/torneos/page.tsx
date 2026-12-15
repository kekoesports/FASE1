import {PrizeEditor} from "@/components/prize-editor";
import { FormatGuide } from "@/components/format-guide";
import { AdminPreview } from "@/components/admin-preview";
import {TournamentBuilder} from "./builder";
import "./organizar.css";
import Link from "next/link";
import { asc, count, desc, eq, inArray, isNull } from "drizzle-orm";
import { getDb } from "@/db";
import { games, seasons, tournaments, registrations, clubs } from "@/db/schema";
import { requirePermission } from "@/lib/guard";
import { Flash } from "@/components/flash";
import { StatusPill } from "@/components/ui";
import { phase, editSchedule } from "./actions";
export default async function Torneos({
  searchParams,
}: {
  searchParams: Promise<{ ok?: string; error?: string; juego?:string; pagina?:string }>;
}) {
  const u = await requirePermission("tournaments.edit");
  const db = getDb(),
    sp = await searchParams;
  const [gs, ss, totals] = await Promise.all([
    db
      .select()
      .from(games)

      .orderBy(asc(games.sort)),
    db.select().from(seasons).where(isNull(seasons.closedAt)),
    db.select({gameId:tournaments.gameId,n:count()}).from(tournaments).groupBy(tournaments.gameId),
  ]);
  const counts=new Map(totals.map(row=>[row.gameId,row.n]));
  const circuits=gs.filter(g=>g.visible || counts.has(g.id));
  const active=circuits.find(g=>String(g.id)===sp.juego)??circuits[0];
  if(!active)return <h1>Organizar torneos · Añade un juego para comenzar</h1>;
  const total=counts.get(active.id)??0;
  const pages=Math.max(1,Math.ceil(total/3));
  const page=Math.max(1,Math.min(pages,Math.floor(Number(sp.pagina)||1)));
  const editions=await db.select().from(tournaments).where(eq(tournaments.gameId,active.id)).orderBy(desc(tournaments.id)).limit(3).offset((page-1)*3);
  const regs=editions.length ? await db.select({tournamentId:registrations.tournamentId,status:registrations.status,clubName:clubs.name}).from(registrations).innerJoin(clubs,eq(clubs.id,registrations.clubId)).where(inArray(registrations.tournamentId,editions.map(t=>t.id))) : [];
  const url=(g:number,p=1)=>"/admin/torneos?juego="+g+"&pagina="+p;
  return (
    <>
      <header className="edition-heading"><h1 className="display-title">Organizar torneos</h1>{u.role==="admin"&&gs.some(g=>g.visible)&&<a className="cta" href="#nuevo-torneo">Nuevo torneo ↗</a>}</header>
      <Flash ok={sp.ok} error={sp.error}/>
      <nav className="edition-games" aria-label="Torneos por juego">{circuits.map(g=><Link key={g.id} href={url(g.id)} aria-current={g.id===active.id?"page":undefined}>{g.name}<small>{counts.get(g.id)??0}</small></Link>)}</nav>
      <h2 className="edition-list-title">Ediciones de {active.name}</h2>{!editions.length&&<p>Todavía no hay torneos de este juego.</p>}
      <div className="op-grid">
        {editions.map((t) => {
          const entries = regs.filter(
            (r) => r.tournamentId === t.id && r.status !== "withdrawn",
          );
          return (
            <article className="op-card" key={t.id}>
              <StatusPill status={t.status} />
              <h2>{t.name}</h2>{t.format==="champions"&&<Link className="link" href={"/admin/torneos/"+t.id+"/sorteo"}>Sorteo Champions ↗</Link>}
              <p>
                {entries.length} inscritos ·{" "}
                {entries.filter((r) => r.status === "checked_in").length}{" "}
                confirmados · BO{t.bestOf}
              </p>
              {active.visible && <Link
                className="link"
                href={
                  "/" +
                  gs.find((g) => g.id === t.gameId)?.slug +
                  "/torneos/" +
                  t.slug
                }
              >
                Ver ficha pública ↗
              </Link>}
              {entries.some(r=>r.status==="early_closed")&&<p><strong>Sin check-in (cierre anticipado)</strong> · {entries.filter(r=>r.status==="early_closed").map(r=>r.clubName).join(", ")}</p>}
              {t.status==="registration"&&!entries.length&&<PrizeEditor gameId={t.gameId} id={t.id} prizes={t.prizes}/>}
              {t.status === "registration" && !entries.length && (
                <details>
                  <summary>Editar fechas y plazas</summary>
                  <form className="op-form" action={editSchedule}>
                    <input type="hidden" name="gameId" value={t.gameId}/><input type="hidden" name="id" value={t.id} />
                    <label>
                      Plazas disponibles
                      {t.format==="champions"?<select name="slots" defaultValue={t.slots}><option>16</option><option>40</option></select>:<input
                        type="number"
                        name="slots"
                        min={t.format==="single"?2:t.format==="champions"?16:4}
                        max={t.format==="single"?128:t.format==="champions"?16:4}
                        defaultValue={t.slots}
                      />}
                    </label>
                    {(
                      [
                        [
                          "close",
                          "Cierre de inscripción",
                          t.registrationClosesAt,
                        ],
                        ["checkin", "Cierre de check-in", t.checkinClosesAt],
                        ["start", "Inicio", t.startsAt],
                      ] as const
                    ).map(([key, label, date]) => (
                      <label key={key}>
                        {label} (UTC)
                        <input
                          type="datetime-local"
                          name={key}
                          defaultValue={date.toISOString().slice(0, 16)}
                          required
                        />
                      </label>
                    ))}
                    <AdminPreview kind="event" name={t.name} bestOf={t.bestOf} zone={t.timezone} game={gs.find(g => g.id === t.gameId)?.name}/>
                    <button className="cta">Guardar calendario</button>
                  </form>
                </details>
              )}
              {["registration", "checkin"].includes(t.status) && (
                <form action={phase}>
                  <input type="hidden" name="gameId" value={t.gameId}/><input type="hidden" name="id" value={t.id} />
                  <button
                    className="cta"
                    disabled={t.status==="checkin" && Date.now()<=t.checkinClosesAt.getTime()}
                    name="step"
                    value={t.status === "registration" ? "freeze" : "bracket"}
                  >
                    {t.status === "registration"
                      ? "Cerrar inscripción y abrir check-in"
                      : "Cerrar check-in y publicar cuadro"}
                  </button>
                </form>
              )}
              {t.status === "checkin" && (
                <>
                  <small>Fin del check-in · {t.checkinClosesAt.toLocaleString("es-ES",{timeZone:t.timezone})} ({t.timezone}).</small>
                  {u.role==="admin" && Date.now()<=t.checkinClosesAt.getTime() && <details>
                    <summary>Cerrar check-in antes de tiempo</summary>
                    <form action={phase} className="op-form">
                      <input type="hidden" name="gameId" value={t.gameId}/><input type="hidden" name="id" value={t.id}/><input type="hidden" name="step" value="early"/>
                      <p>Quedan {Math.ceil((t.checkinClosesAt.getTime()-Date.now())/60000)} minutos.</p>
                      {(["checked_in","registered"] as const).map(status=><p key={status}><strong>{status==="registered"?"Perderán su plaza":"Confirmados"}</strong> · {entries.filter(r=>r.status===status).map(r=>r.clubName).join(", ")||"Ninguno"}</p>)}
                      <label>Motivo del cierre anticipado<textarea required maxLength={500} name="reason"/></label>
                      <label><input type="checkbox" required name="confirm"/> Confirmo el cierre anticipado y el aviso a los clubes afectados.</label>
                      <button className="cta">Confirmar cierre anticipado</button>
                    </form>
                  </details>}
                </>
              )}
              {t.status === "live" && (
                <Link className="cta" href="/admin/partidos">
                  Dirigir partidos →
                </Link>
              )}
              {t.status === "finished" && (
                <Link className="cta" href="/admin/clasificacion">
                  Publicar clasificación →
                </Link>
              )}
            </article>
          );
        })}
      </div>
      {pages>1&&<nav className="edition-pager" aria-label="Páginas de ediciones">{page>1&&<Link href={url(active.id,page-1)}>← Anterior</Link>}<span>{page} de {pages}</span>{page<pages&&<Link href={url(active.id,page+1)}>Siguiente →</Link>}</nav>}
      <details className="edition-guide"><summary>Consultar la guía de formatos</summary><FormatGuide/></details>
      {u.role === "admin" && gs.some(g=>g.visible) && (
        <TournamentBuilder key={active.id} gs={gs.filter(g=>g.visible)} ss={ss} initial={active.visible?active.id:gs.find(g=>g.visible)!.id}/>

      )}
    </>
  );
}

export const metadata={title:"Organizar torneos · Panel"};
