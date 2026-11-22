import Link from "next/link";
import { Radio } from "lucide-react";
import { and, eq, isNull } from "drizzle-orm";
import { redirect } from "next/navigation";
import { getDb } from "@/db";
import { clubMembers } from "@/db/schema";
import { currentUser } from "@/lib/auth";
import { requireUser } from "@/lib/guard";
import { isCreatorDemo } from "@/lib/creator-demo";
import type { MatchOverview } from "@/lib/match-overview";
import { casterChannel, changeStream, fixtureStreams, streamOpen, streamStatus } from "@/lib/match-streams";

async function submit(id:number, regA:number, regB:number, form:FormData) {
  "use server";
  const path="/partidos/"+id, user=await requireUser(path);
  const vote=form.get("vote");
  const result=vote===null ? await changeStream(getDb(),user.id,id,{kind:"request",regA,regB})
    : vote==="yes" || vote==="no" ? await changeStream(getDb(),user.id,id,{kind:"vote",allow:vote==="yes",request:Number(form.get("request"))})
    : {error:"Decisión no válida."};
  redirect(path+"?"+new URLSearchParams(result.error?{error:result.error}:{ok:result.ok!})+"#stream");
}
export async function MatchStream({match}:{match:MatchOverview}) {
  const {m,t,a,b}=match;
  if (!a || !b || !m.regAId || !m.regBId) return <section id="stream" className="stream-panel"><h2>Retransmisión</h2><p>Las solicitudes se abrirán cuando el cuadro asigne a los dos clubes.</p></section>;
  const db=getDb(), user=await currentUser();
  const [rows,channel,memberships]=await Promise.all([
    fixtureStreams(db,m.id,m.regAId,m.regBId),user?casterChannel(db,user.id):null,
    user?.player?db.select({club:clubMembers.clubId}).from(clubMembers).where(and(eq(clubMembers.playerId,user.player.id),
      eq(clubMembers.gameId,t.gameId),eq(clubMembers.role,"captain"),isNull(clubMembers.leftAt))):[],
  ]);
  const club=memberships.find(c=>c.club===a.id || c.club===b.id)?.club;
  const own=rows.some(({request:r})=>r.casterId===user?.id);
  const visible=rows.map(row=>row.request).filter(r=>club || r.casterId===user?.id || streamStatus(r)==="approved");
  const open=streamOpen(m.status) && t.status!=="finished";
  const action=submit.bind(null,m.id,m.regAId,m.regBId);
  return <section id="stream" className="stream-panel" aria-labelledby="stream-title">
    <header><Radio aria-hidden="true"/><h2 id="stream-title">Retransmisión</h2></header>
    {open && <p>El caster propone su canal. Para retransmitir, las dos capitanías deben dar permiso.</p>}
    {!open && !visible.length && <p>Solicitudes cerradas para este partido.</p>}
    {visible.map(r=>{
      const status=streamStatus(r), myVote=club===a.id?r.voteA:r.voteB;
      const demo=isCreatorDemo() && new URL(r.channel).hostname.endsWith(".example.test");
      return <article key={r.id} className="stream-entry">
        <strong>{status==="approved"?"Stream autorizado":status==="denied"?"Stream denegado":open?"Pendiente de permiso":"Solicitud caducada"}</strong>
        <a className="link" href={demo?"/emision-demo":r.channel} target="_blank" rel="noopener noreferrer">{demo?new URL(r.channel).hostname+" · demo":new URL(r.channel).host+new URL(r.channel).pathname} ↗</a>
        <ul>{[[a.name,r.voteA],[b.name,r.voteB]].map(([name,vote])=><li key={String(name)}>{name} · {vote===true?"Aceptado":vote===false?"Rechazado":status==="denied"?"Sin decisión":"Pendiente"}</li>)}</ul>
        {open && club && myVote===null && status==="pending" && <form action={action}>
          <input type="hidden" name="request" value={r.id}/>
          <button className="cta" name="vote" value="yes">Autorizar stream</button>
          <button className="cta secondary" name="vote" value="no">Denegar stream</button>
        </form>}
        {open && club && myVote===true && status!=="denied" && <form action={action}>
          <input type="hidden" name="request" value={r.id}/>
          <button className="link" name="vote" value="no">Retirar permiso</button>
        </form>}
      </article>;
    })}
    {open && !own && (channel?<form action={action}><button className="cta">Solicitar stream</button></form>:
      <Link className="link" href={user?"/creadores":"/entrar?next="+encodeURIComponent("/partidos/"+m.id+"#stream")}>Solicitar stream ↗</Link>)}
  </section>;
}
