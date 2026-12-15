import {CalendarDays, Flag, Layers3, Swords, Check, LockKeyhole, Gamepad2, ExternalLink} from "lucide-react";
import { careerAwards, type Career } from "@/lib/profile-awards";
import { accountNames } from "@/lib/player-identity";

const careers = {torneos:Flag,series:Swords,juegos:Layers3,años:CalendarDays};
export function CareerBoard({career}:{career:Career}) {
  const awards=careerAwards(career);
  return <section id="awards" className="career-board"><h2>Insignias del circuito</h2>
    <p>{awards.filter(a=>a.unlocked).length} de {awards.length} conseguidas</p>
    <div className="career-grid">{Object.entries(careers).map(([key,Icon])=>{
      const track=awards.filter(a=>a.track===key);
      const next=track.find(a=>!a.unlocked)??track[track.length-1];
      return <article key={key}><header><Icon aria-hidden size={21}/><h3>{next.name}</h3></header>
        <p>{next.value} / {next.target} {next.unit}{next.unit==="año"?" de trayectoria":""}</p>
        <progress aria-label={next.name} value={Math.min(next.value,next.target)} max={next.target}/>
        <ul>{track.map(a=><li key={a.id} data-earned={a.unlocked}>{a.unlocked?<Check size={14}/>:<LockKeyhole size={12}/>}<span>{a.title}</span><small>{a.target}</small><span className="sr-only">{a.unlocked?"Conseguida":"Pendiente"}</span></li>)}</ul>
      </article>;
    })}</div></section>;
}
export function PublicAccounts({accounts}:{accounts:{provider:string; label:string; demo:boolean}[]}) {
  return <section className="account-showcase"><h2>Cuentas conectadas</h2>
    {accounts.length?<ul>{accounts.map(l=>{
      const href=!l.demo && l.provider==="twitter" && /^@?\w{1,15}$/.test(l.label)?"https://x.com/"+l.label.replace(/^@/,""):
        !l.demo && l.provider==="steam" && /\d{17}$/.test(l.label)?"https://steamcommunity.com/profiles/"+l.label.slice(-17):undefined;
      return <li key={l.provider}><div aria-hidden className={"provider-mark "+l.provider}>{l.provider==="twitter"?"𝕏":l.provider==="riot"?<Swords/>:<Gamepad2/>}</div>
        <div><small>{accountNames[l.provider]??l.provider}</small><strong>{href?<a href={href} rel="me noreferrer">{l.label} <ExternalLink size={12}/></a>:l.label}</strong></div>
        <span className="account-status">{l.demo?"Ejemplo":"Verificada"}</span></li>;
    })}</ul>:<p>Sin identificadores públicos.</p>}</section>;
}
