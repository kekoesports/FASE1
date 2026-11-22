"use client";
import {useEffect,useState} from "react";
import {useRouter} from "next/navigation";
import {Crosshair,UsersRound} from "lucide-react";
import type {scrimRosters,scrimState} from "@/lib/scrims";
type Roster=Awaited<ReturnType<typeof scrimRosters>>;
export function RefreshQueue(){
  const router=useRouter();
  useEffect(()=>{const refresh=()=>{if(!document.hidden)router.refresh()};const id=setInterval(refresh,6000);document.addEventListener("visibilitychange",refresh);return ()=>{clearInterval(id);document.removeEventListener("visibilitychange",refresh)}},[router]);
  return null;
}
export function QueueForm({roster,id,action,counts}:{roster:Roster;id:number;action:(data:FormData)=>Promise<void>;counts:Awaited<ReturnType<typeof scrimState>>["counts"]}){
  const own=roster.filter(p=>p.id===id);
  const [game,select]=useState(own[0]?.game??0),[mode,setMode]=useState("solo"),[ids,setIds]=useState([id]);
  const current=own.find(p=>p.game===game);
  if(!current)return <p>Necesitas una plantilla activa de VALORANT, LoL o CS2 en un club admitido para buscar partida.</p>;
  return <form action={action} className="scrim-panel"><h2>Buscar entrenamiento</h2><label>Juego <select name="game" value={game} onChange={e=>{select(+e.target.value);setMode("solo");setIds([id])}}>{own.map(p=><option key={p.game} value={p.game}>{p.name}</option>)}</select></label>
    <div className="scrim-grid">{[["solo","Individual"],["team","Quinteto del club"]].map(([key,title])=><button type="button" key={key} aria-pressed={mode===key} disabled={key==="team"&&current.role!=="captain"} onClick={()=>setMode(key)}>{key==="solo"?<Crosshair/>:<UsersRound/>}<strong>{title}</strong><span>{key==="solo"?"Diez jugadores forman dos equipos.":"La capitanía elige cinco para buscar otro club."}</span><small>{key==="solo"?(counts.find(c=>c.game===game&&c.mode===key)?.n??0)+" jugadores":Math.floor((counts.find(c=>c.game===game&&c.mode===key)?.n??0)/5)+" quintetos"} en cola</small></button>)}</div>
    {mode==="team"&&<fieldset><legend>{current.clubName} · {ids.length}/5 titulares</legend>{roster.filter(p=>p.game===game&&p.club===current.club).map(p=><label key={p.id}><input type="checkbox" checked={ids.includes(p.id)} disabled={p.id===id||(!ids.includes(p.id)&&ids.length===5)} onChange={e=>setIds(e.target.checked?[...ids,p.id]:ids.filter(x=>x!==p.id))}/> {p.nick}</label>)}</fieldset>}
    <input type="hidden" name="mode" value={mode}/>{ids.map(x=><input type="hidden" key={x} name="player" value={x}/>)}
    <button className="cta" name="action" value="join" disabled={mode==="team"&&ids.length!==5}>Buscar scrim ↗</button><small>La búsqueda caduca a los 30 minutos.</small>
  </form>;
}
