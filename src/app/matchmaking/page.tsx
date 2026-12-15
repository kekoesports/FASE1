import {redirect} from "next/navigation";
import {Shell} from "@/components/shell";
import {PlayerPortrait} from "@/components/player-portrait";
import {Container, ClubBadge} from "@/components/ui";
import {getDb} from "@/db";
import {requireMember} from "@/lib/guard";
import {manageScrim,scrimRosters,scrimState} from "@/lib/scrims";
import {QueueForm,RefreshQueue} from "./queue";
import "./scrims.css";

export const metadata={title:"Matchmaking · Scrims",robots:{index:false,follow:false}};
async function change(form:FormData){
  "use server";
  const u=await requireMember("/matchmaking");
  const message=u.player?await manageScrim(getDb(),u.player.id,{action:String(form.get("action")),game:Number(form.get("game")),mode:String(form.get("mode")),ids:form.getAll("player").map(Number),token:String(form.get("token")),lobby:String(form.get("lobby")??"").trim()}):"Necesitas una ficha de jugador.";
  redirect("/matchmaking?aviso="+encodeURIComponent(message));
}
export default async function Matchmaking({searchParams}:{searchParams:Promise<{aviso?:string}>}){
  const u=await requireMember("/matchmaking"),id=u.player?.id??0;
  const [{mine,group,counts},all,{aviso}]=await Promise.all([scrimState(getDb(),id),scrimRosters(getDb()),searchParams]);
  const own=all.filter(p=>p.id===id);
  const roster=all.filter(p=>own.some(o=>p.game===o.game&&p.club===o.club));
  const game=own.find(p=>p.game===mine?.game)?.name;
  return <Shell><Container className="scrim-page"><header className="scrim-hero"><small>ENTRENAMIENTO PRIVADO · 5 VS 5</small><h1>Matchmaking</h1><p>Encuentra rival para practicar. Las scrims quedan fuera de la clasificación oficial.</p></header>
  {aviso&&<p role="status">{aviso}</p>}
  {!mine?<QueueForm roster={roster} id={id} action={change} counts={counts}/>:<section className="scrim-panel"><small>{game} · {mine.mode==="team"?"Club contra club":"Individual"}</small>
    <h2>{mine.room?"Partida encontrada":"Buscando rival…"}</h2>
    {!mine.room&&<p>{mine.mode==="team"?"Tu quinteto está en cola. Esperando a otro club.":(counts.find(c=>c.game===mine.game&&c.mode==="solo")?.n??0)+" de 10 jugadores en cola."}</p>}
    <div className="scrim-grid">{(mine.room?[1,2]:[null]).map(side=><article key={side??0}><h3>{mine.mode==="team" && group.filter(p=>p.side===side).slice(0,1).map(p=><ClubBadge key={p.slug} slug={p.slug} tag={p.tag} size={32}/>)}{mine.room?(mine.mode==="team"?group.find(p=>p.side===side)?.club:"Equipo "+side):"Tu convocatoria"}</h3>{group.filter(p=>p.side===side).map(p=><p key={p.id}><PlayerPortrait nick={p.nick} size={28}/>{p.nick}{p.id===p.leader?" · Responsable":""}</p>)}</article>)}</div>
    <form action={change}><input type="hidden" name="token" value={mine.room??mine.ticket}/>
    {mine.room&&<><h3>Acceso a la partida</h3><p>{mine.lobby||"Un responsable debe crear la personalizada en el juego y compartir aquí el código o la dirección del servidor."}</p>
    {mine.leader===id&&<><label>Código o servidor <input name="lobby" maxLength={80} defaultValue={mine.lobby}/></label> <button name="action" value="lobby">Guardar acceso</button></>}</>}
    {!mine.room?<button name="action" value="leave">Cancelar búsqueda</button>:mine.leader===id?<button name="action" value="close">Cerrar entrenamiento</button>:null}</form>
  </section>}<RefreshQueue/></Container></Shell>;
}
