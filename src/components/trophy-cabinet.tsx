"use client";
import Link from "next/link";
import { useState } from "react";
import { ChevronLeft, ChevronRight, Search } from "lucide-react";
import { EditionTrophy } from "./edition-trophy";

export type CabinetItem = { id:number; edition:number; name:string; tier:"gold"|"silver"|"season"; detail:string; href?:string };
const levels = {gold:"Campeón", silver:"Finalista", season:"Campeón de temporada"};
const pageSize = 8;
const normalize = (s:string) => s.normalize("NFD").replace(/\p{M}/gu,"").toLocaleLowerCase("es");

export function TrophyCabinet({items}:{items:CabinetItem[]}) {
  const [search, setSearch] = useState("");
  const [tier, setTier] = useState("");
  const [page, setPage] = useState(0);
  const matches = items.filter(t => (!tier || tier === t.tier) && normalize(t.name+" "+t.detail).includes(normalize(search.trim())));
  const pages = Math.ceil(matches.length/pageSize);
  const current = Math.min(page, Math.max(0,pages-1));
  const start = current*pageSize;
  if (!items.length) return <p className="cabinet-empty">Todavía no hay trofeos en esta vitrina.</p>;
  return <div className="trophy-cabinet">
    <div className="cabinet-tools"><strong>{items.length} {items.length===1?"trofeo":"trofeos"}</strong>
      {items.length>pageSize && <><label><Search size={15}/><input type="search" aria-label="Buscar trofeos" placeholder="Buscar torneo o juego" value={search} onChange={e=>{setSearch(e.target.value);setPage(0);}}/></label>
      <select aria-label="Tipo de trofeo" value={tier} onChange={e=>{setTier(e.target.value);setPage(0);}}><option value="">Todos los trofeos</option>{Object.entries(levels).map(([key,name])=><option key={key} value={key}>{name}</option>)}</select></>}
    </div>
    <ul className="cabinet-grid" data-compact={matches.length<=2}>{matches.slice(start,start+pageSize).map(t=><li key={t.id} data-metal={t.tier}>
      <div className="cabinet-stage"><EditionTrophy name={t.name} edition={t.edition} interactive silver={t.tier==="silver"}/></div>
      <div className="cabinet-caption"><small>{levels[t.tier]}</small><h3>{t.href?<Link href={t.href}>{t.name} ↗</Link>:t.name}</h3><p>{t.detail}</p></div>
    </li>)}</ul>
    {!matches.length && <p role="status" className="cabinet-empty">Ningún trofeo coincide con la búsqueda.</p>}
    {items.length>pageSize && <div className="cabinet-pages"><span aria-live="polite">{matches.length?start+1:0}–{Math.min(start+pageSize,matches.length)} de {matches.length}</span>
      <button aria-label="Página anterior de trofeos" disabled={current===0} onClick={()=>setPage(current-1)}><ChevronLeft/></button>
      <button aria-label="Página siguiente de trofeos" disabled={current+1>=pages} onClick={()=>setPage(current+1)}><ChevronRight/></button></div>}
  </div>;
}
