import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { ClubBadge } from "./ui";
import { fmtDateTime } from "@/lib/format";
import type { profileFixtures } from "@/lib/queries";

export function ProfileFixtures({rows,captainIds=[]}:{rows:Awaited<ReturnType<typeof profileFixtures>>;captainIds?:number[]}) {
  const rank=(status:string)=>status==="live"?0:status==="review"?1:2;
  rows=[...rows].sort((a,b)=>rank(a.m.status)-rank(b.m.status));
  return <section className="profile-fixtures" id="partidos"><h2>Partidos en curso y próximos</h2>
    {!rows.length && <p>Sin encuentros pendientes con rival asignado.</p>}
    <div>{rows.map(({m,t,a,b})=>{
      if(!a||!b)return null;
      const report=captainIds.includes(m.id)&&m.status==="live";
      return <Link key={m.id} href={"/partidos/"+m.id+(report?"#resultado":"")}>
        <small>{m.status==="live"?"● EN JUEGO":m.status==="review"?"EN REVISIÓN":"PROGRAMADO"} · {t.name}</small>
        <strong><ClubBadge slug={a.slug} tag={a.tag} size={28}/>{a.name}<i>vs</i><ClubBadge slug={b.slug} tag={b.tag} size={28}/>{b.name}</strong>
        <span>{m.scheduledAt?fmtDateTime(m.scheduledAt):"Horario por confirmar"} · Ronda {m.round}</span>
        <em>{report?"Gestionar resultado":"Abrir partido"} <ArrowUpRight size={16}/></em>
      </Link>;
    })}</div></section>;
}
