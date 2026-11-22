import { and, desc, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { resultProposals, seasons } from "@/db/schema";
import { confirmAction, disputeAction, reportAction } from "@/app/cuenta/actions";
import type { MatchOverview } from "@/lib/match-overview";

export async function MatchResultDesk({match,club}:{match:MatchOverview;club:number}) {
  const {m,t,a,b}=match;
  const [proposal]=await getDb().select().from(resultProposals).where(and(eq(resultProposals.matchId,m.id),eq(resultProposals.status,"pending"))).orderBy(desc(resultProposals.id)).limit(1);
  const [season]=t.seasonId?await getDb().select({closed:seasons.closedAt}).from(seasons).where(eq(seasons.id,t.seasonId)):[];
  const hidden=<><input type="hidden" name="clubId" value={club}/><input type="hidden" name="matchId" value={m.id}/></>;
  return <section id="resultado" className="hub-panel result-desk"><p className="overline">Capitanía · BO{m.bestOf}</p><h2>Acta del partido</h2>
    {m.status==="live" && !proposal && <form className="op-form" action={reportAction}>{hidden}
      <div className="score-fields">{[["scoreA",a?.name],["scoreB",b?.name]].map(([name,team])=><label key={name}>{team}<input type="number" required min={0} max={Math.ceil(m.bestOf/2)} name={name}/></label>)}</div>
      <button className="cta">Enviar resultado</button></form>}
    {m.status==="live" && proposal && <><p>{proposal.submittedByClubId===club?"Tu propuesta espera confirmación":"El rival propone este marcador"} · {a?.name} {proposal.scoreA}–{proposal.scoreB} {b?.name}</p><p>El plazo para confirmar vence a las {new Date(+proposal.createdAt+15*60000).toLocaleTimeString("es-ES",{hour:"2-digit",minute:"2-digit",timeZone:t.timezone})} ({t.timezone}). Si falta respuesta, organización recibe un ticket de revisión. El marcador sigue pendiente.</p>
      {proposal.submittedByClubId!==club && <form action={confirmAction}>{hidden}<input type="hidden" name="proposalId" value={proposal.id}/><button className="cta">Confirmar resultado</button></form>}</>}
    {m.status==="scheduled" && <p>El acta se abre cuando el encuentro entra en juego.</p>}
    {m.status==="review" && <p>La organización está revisando la reclamación.</p>}
    {m.status==="official" && <p>Resultado oficial · {a?.name} {m.scoreA}–{m.scoreB} {b?.name}</p>}
    {((m.status==="official"&&!season?.closed)||(m.status==="live"&&proposal&&proposal.submittedByClubId!==club))&&
      <details><summary>Reclamar acta</summary><form action={disputeAction} className="op-form">{hidden}
        <label>Motivo<textarea required name="reason" minLength={10} maxLength={3000}/></label>
        <label>Evidencia opcional<input name="evidence" maxLength={2000}/></label><button className="cta secondary">Enviar reclamación</button>
      </form></details>}
  </section>;
}
