"use client";
import {useState} from "react";
import {championsLayout} from "@/lib/champions-format";
export function TournamentCapacity() {
  const [size,setSize]=useState(16);
  const layout=championsLayout(size);
  return <>
    <label>Formato<select name="format" defaultValue="champions"><option value="champions">Champions · Liga y repesca</option></select></label>
    <label>Plazas<select name="slots" value={size} onChange={e=>setSize(Number(e.target.value))}><option>16</option><option>40</option></select></label>
    <small>Cuatro jornadas BO1. Los {layout.direct} primeros avanzan directamente. Del {layout.direct+1}.º al {layout.qualified}.º juegan la repesca. {layout.matches} partidos en {layout.weeks} semanas.</small>
  </>;
}
