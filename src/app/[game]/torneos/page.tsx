import {pageMeta} from "@/lib/seo";
import {notFound} from "next/navigation";
import {gameBySlug,tournamentsForGame} from "@/lib/queries";
import {formatNames} from "@/lib/weekly";
import {TournamentFlip} from "@/components/tournament-flip";
export async function generateMetadata({params}:{params:Promise<{game:string}>}){const g=await gameBySlug((await params).game);return g?pageMeta("Torneos Open de "+g.name,"Consulta torneos open del circuito amateur y semiprofesional de "+g.name+" en España.","/"+g.slug+"/torneos"):{};}
export default async function Torneos({params}:{params:Promise<{game:string}>}){
 const g=await gameBySlug((await params).game);if(!g)notFound();
 const rows=await tournamentsForGame(g.id);
 const state=(t:typeof rows[number])=>t.status==="registration"?(+t.registrationClosesAt>=Date.now()&&t.registered<t.slots?"Inscripción abierta":"Inscripción cerrada"):({checkin:"Check-in",live:"En juego",finished:"Finalizados"}[t.status as "live"]??t.status);
 return <section className="competition-shelf"><h1>Torneos de {g.name}</h1>{["Inscripción abierta","Check-in","En juego","Inscripción cerrada","Finalizados"].map(label=>{
 const list=rows.filter(t=>state(t)===label);return list.length>0&&<section key={label}><h2>{label} <small>{list.length}</small></h2><div className="match-shelf">{list.map((t,i)=><TournamentFlip key={t.id} t={{entrants:t.entrants,name:t.name,date:t.startsAt.toISOString(),game:g.name,href:"/"+g.slug+"/torneos/"+t.slug,label:label==="Finalizados"?"Finalizado":label,format:formatNames[t.format]+" · BO"+t.bestOf,registered:t.registered,slots:t.slots,checks:t.checks,people:t.people,feature:label==="Inscripción abierta"&&i===0,image:label==="Finalizados"?"/arena.webp":"/equipo-arena.webp"}}/>)}</div></section>})}{!rows.length&&<p>Todavía no hay ediciones publicadas.</p>}</section>
}
