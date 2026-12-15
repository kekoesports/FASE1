"use client";
import {useState} from "react";
import {TournamentFlip,type TournamentInfo} from "./tournament-flip";

const states=["Inscripción abierta","Check-in","En juego","Inscripción cerrada","Finalizado"];
export function EditionShelf({rows,game}:{rows:TournamentInfo[];game:string}){
  const [filter,setFilter]=useState("Todos");
  const sorted=[...rows].sort((a,b)=>states.indexOf(a.label)-states.indexOf(b.label));
  const visible=filter==="Todos"?sorted:sorted.filter(r=>r.label===filter);
  return <section id="torneos" className="edition-shelf" aria-labelledby="ediciones-heading">
    <header><h2 id="ediciones-heading">Torneos de {game}</h2>
      {rows.length>0&&<div role="group" aria-label="Filtrar torneos por estado">{["Todos",...states.filter(s=>rows.some(r=>r.label===s))].map(s=><button type="button" key={s} aria-pressed={s===filter} onClick={()=>setFilter(s)}>{s==="Finalizado"?"Finalizados":s}<small>{s==="Todos"?rows.length:rows.filter(r=>r.label===s).length}</small></button>)}</div>}
    </header>
    {rows.length?<div className="edition-grid">{visible.map(r=><TournamentFlip key={r.href} t={r}/>)}</div>:<p>Todavía no hay ediciones publicadas.</p>}
  </section>;
}
