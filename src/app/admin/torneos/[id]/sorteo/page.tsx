import Link from "next/link";
import {notFound} from "next/navigation";
import {eq} from "drizzle-orm";
import {getDb} from "@/db";
import {games,tournaments} from "@/db/schema";
import {tournamentBySlug} from "@/lib/queries";
import {back,requirePermission} from "@/lib/guard";
import {championsDraw,orderedSeeds} from "@/lib/champions";
import {recordChampionsRounds} from "@/lib/champions-rounds";
import {DomainError,generateBracket} from "@/lib/competition";
import {Flash} from "@/components/flash";
import "@/components/champions.css";
export default async function Draw({params,searchParams}:{params:Promise<{id:string}>;searchParams:Promise<{error?:string;ok?:string}>}){
 await requirePermission("tournaments.edit");
 const id=Number((await params).id);if(!Number.isSafeInteger(id))notFound();
 const db=getDb();const [edition]=await db.select().from(tournaments).where(eq(tournaments.id,id));
 if(edition?.format!=="champions")notFound();
 const [g]=await db.select().from(games).where(eq(games.id,edition.gameId));
 const data=(await tournamentBySlug(g.id,edition.slug))!;
 const seeds=orderedSeeds(data.regs.filter(e=>e.r.status==="checked_in").map(e=>e.r));
 const name=(id:number|null)=>data.regs.find(e=>e.r.id===id)?.c.name??"Pendiente";
 const fixtures=data.ms.filter(x=>x.m.stage==="league").map(x=>x.m);
 const pot=edition.slots/4;
 const draw=fixtures.length?fixtures:seeds.length===edition.slots?championsDraw(seeds,id).filter(r=>r[2]==="league").map(([round,position,,regAId,regBId])=>({round,position,regAId,regBId})):[];
 const path="/admin/torneos/"+id+"/sorteo";
 async function publish(){ "use server";await requirePermission("tournaments.edit");try{await generateBracket(getDb(),id)}catch(e){if(e instanceof DomainError)back(path,"error",e.message);throw e}back(path,"ok","Sorteo publicado.");}
 async function save(f:FormData){ "use server";const u=await requirePermission("matches.result");try{await recordChampionsRounds(getDb(),Number(f.get("match")),Number(f.get("a")),Number(f.get("b")),u.id,id)}catch(e){if(e instanceof DomainError)back(path,"error",e.message);throw e}back(path,"ok","Rondas guardadas.");}
 return <main><Link className="link" href={"/admin/torneos?juego="+g.id}>← Organizar torneos</Link><p className="overline">Sorteo Champions · {fixtures.length?"Publicado":"Vista previa"}</p><h1>{edition.name}</h1><Flash {...await searchParams}/>
 <p>{seeds.length} de {edition.slots} clubes confirmados. Las semillas se reparten por orden en cuatro bombos de {pot}.</p>
 <div className="champ-pots">{[0,1,2,3].map(p=><section className="op-card" key={p}><h3>Bombo {p+1}</h3>{seeds.slice(p*pot,p*pot+pot).map(reg=><p key={reg}>{name(reg)}</p>)}</section>)}</div>
 <p>Un rival de cada bombo y una serie por semana. La vista previa se conserva al publicar con los mismos participantes.</p>
 {edition.status==="checkin"&&draw.length>0&&<form action={publish}><button className="cta">Publicar sorteo al cerrar el check-in</button></form>}
 <Link className="link" href={"/"+g.slug+"/torneos/"+edition.slug+"?vista=cuadro#clasificacion"}>Ver clasificación y eliminatorias ↗</Link>
 <div className="champ-pots">{[1,2,3,4].map(r=><section key={r} className="op-card"><h3>Jornada {r}</h3>{draw.filter(m=>m.round===r).sort((a,b)=>a.position-b.position).map(m=><p key={m.position}>{name(m.regAId)} · {name(m.regBId)}</p>)}</section>)}</div>
 {g.slug==="counter-strike-2"&&fixtures.length>0&&<details className="op-card"><summary>Rondas de los BO1 oficiales</summary><p>La repesca se asigna cuando las {edition.slots*2} actas tienen marcador de rondas.</p>{fixtures.filter(m=>m.officialAt).map(m=><form className="op-form" action={save} key={m.id}><input type="hidden" name="match" value={m.id}/><label>{name(m.regAId)}<input required type="number" min="0" name="a" defaultValue={m.roundsA??""}/></label><label>{name(m.regBId)}<input required type="number" min="0" name="b" defaultValue={m.roundsB??""}/></label><button>Guardar rondas</button></form>)}</details>}</main>
}