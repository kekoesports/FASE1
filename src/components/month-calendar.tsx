import Link from "next/link";
import { CalendarDays, ChevronLeft, ChevronRight } from "lucide-react";
import { ClubBadge, clubBadgeImage } from "./ui";
import type { matchesWithClubs } from "@/lib/queries";

type Fixture = Awaited<ReturnType<typeof matchesWithClubs>>[number];
const zone = "Europe/Madrid";
const dayKey = new Intl.DateTimeFormat("sv-SE",{timeZone:zone,year:"numeric",month:"2-digit",day:"2-digit"});
const monthTitle = new Intl.DateTimeFormat("es-ES",{timeZone:"UTC",month:"long",year:"numeric"});
const dayTitle = new Intl.DateTimeFormat("es-ES",{timeZone:"UTC",weekday:"long",day:"numeric",month:"long"});
const time = new Intl.DateTimeFormat("es-ES",{timeZone:zone,hour:"2-digit",minute:"2-digit"});

export function MonthCalendar({slug, month, tournament, options, rows}:{
  slug:string;month?:string;tournament?:string;options:{name:string;slug:string}[];rows:Fixture[]
}) {
  const today = dayKey.format(new Date());
  const selected = month && /^(?:19|20)\d{2}-(?:0[1-9]|1[0-2])$/.test(month) ? month : today.slice(0,7);
  const first = new Date(selected+"-01T12:00:00Z");
  const year = first.getUTCFullYear(), index = first.getUTCMonth();
  const offset = (first.getUTCDay()+6)%7;
  const days = new Date(Date.UTC(year,index+1,0)).getUTCDate();
  const byDay = new Map<string,Fixture[]>();
  const months = new Set<string>();
  for (const row of rows) {
    if (!row.m.scheduledAt) continue;
    const key=dayKey.format(row.m.scheduledAt);
    months.add(key.slice(0,7));
    if (key.startsWith(selected)) byDay.set(key,[...(byDay.get(key)??[]),row]);
  }
  const events = [...byDay.entries()].sort(([a],[b])=>a.localeCompare(b));
  const trailing = (7 - (offset + days) % 7) % 7;
  const href=(value:string) => "/"+slug+"/calendario?"+new URLSearchParams(tournament ? {mes:value,torneo:tournament} : {mes:value});
  const orderedMonths = [...months].sort();
  const nearby = orderedMonths.find(m=>m>selected) ?? orderedMonths.at(-1);
  const next=(step:number)=>new Date(Date.UTC(year,index+step,1)).toISOString().slice(0,7);
  return <div className="month-calendar">
    <div className="month-tools"><h2>{monthTitle.format(first)}</h2>
      <nav aria-label="Cambiar mes"><Link href={href(next(-1))} aria-label="Mes anterior"><ChevronLeft/></Link><Link href={href(today.slice(0,7))}>Este mes</Link><Link href={href(next(1))} aria-label="Mes siguiente"><ChevronRight/></Link></nav>
      <form method="get"><input type="hidden" name="mes" value={selected}/><label>Torneo <select name="torneo" defaultValue={tournament??""}><option value="">Todos los torneos</option>{options.map(t=><option key={t.slug} value={t.slug}>{t.name}</option>)}</select></label><button>Filtrar</button></form>
    </div>
    <div className="month-grid"><div className="month-week">{["Lun","Mar","Mié","Jue","Vie","Sáb","Dom"].map(d=><b key={d}>{d}</b>)}</div>
      {Array.from({length:offset},(_,i)=><span className="month-pad" key={"pad"+i}/>)}
      {Array.from({length:days},(_,i)=>{
        const key=selected+"-"+String(i+1).padStart(2,"0"), fixtures=byDay.get(key);
        if (!fixtures) return <span key={key} className="month-day" aria-current={today===key?"date":undefined}>{i+1}</span>;
        const count = fixtures.length, label = count === 1 ? "partido" : "partidos";
        const crests = [fixtures[0].a,fixtures[0].b].filter(team => team && clubBadgeImage(team.slug));
        return <a key={key} className="month-day has-fixture" aria-current={today===key?"date":undefined}
          href={"#agenda-"+key} aria-label={i+1+" · "+count+" "+label}>
          <strong>{i+1}</strong>
          <span className="month-count">{count}<span>{label}</span></span>
          <span className="month-crests" aria-hidden="true">{crests.map(team=>team && <ClubBadge key={team.id} slug={team.slug} tag={team.tag} size={18}/>)}</span>
        </a>;
      })}
      {Array.from({length:trailing},(_,i)=><span className="month-pad" key={"tail"+i}/>)}
    </div>
    <p className="calendar-timezone">Horarios de Madrid · {events.reduce((count,[,fixtures])=>count+fixtures.length,0)} partidos</p>
    {events.length===0 && <p className="calendar-empty"><CalendarDays/> Aún no hay partidos programados para este mes. {nearby && <Link className="link" href={href(nearby)}>Ver {monthTitle.format(new Date(nearby+"-01T12:00:00Z"))} ↗</Link>}</p>}
    {events.map(([key,list])=><section id={"agenda-"+key} key={key} className="calendar-agenda"><h3>{dayTitle.format(new Date(key+"T12:00:00Z"))}</h3>{list.map(({m,t,a,b})=><Link href={"/partidos/"+m.id} key={m.id} className="calendar-fixture">
      <time dateTime={m.scheduledAt!.toISOString()}>{time.format(m.scheduledAt!)}</time><span className="calendar-duel">{a&&<ClubBadge slug={a.slug} tag={a.tag} size={28}/>}<b>{a?.name??"Por decidir"}</b><em>{m.status==="official"?m.scoreA+"–"+m.scoreB:"vs"}</em>{b&&<ClubBadge slug={b.slug} tag={b.tag} size={28}/>}<b>{b?.name??"Por decidir"}</b></span><small>{t.name} · Ronda {m.round}</small><ChevronRight size={16}/></Link>)}</section>)}
  </div>;
}
