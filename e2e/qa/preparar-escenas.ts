import {writeFileSync} from "node:fs";
import {eq,asc,and,isNull} from "drizzle-orm";
import {createDb} from "../../src/db";
import * as s from "../../src/db/schema";
import {createOpen} from "../../src/lib/pilot";
import {registerClub,freezeRosters,checkIn,generateBracket,startMatch,reportResult} from "../../src/lib/competition";
const url=new URL(process.env.DATABASE_URL!);if(url.hostname!=="127.0.0.1"||url.pathname!=="/fase1_qa_fix_e2e")throw Error("Destino inesperado");const db=createDb(url.href);
// Sólo crea las tres escenas persistentes de la galería en la copia de correcciones.
async function fixtures(){
const [g]=await db.select().from(s.games).where(eq(s.games.slug,"valorant"));
const [u]=await db.select().from(s.users).where(eq(s.users.role,"admin"));
const clubs=await db.select().from(s.clubs).where(eq(s.clubs.admission,"approved")).orderBy(asc(s.clubs.id)).limit(4);
const meta:Record<string,string>={};
for(const [key,name] of [["cierre","Copa Cantera · Check-in"],["completo","Copa Cantera · Plazas cubiertas"],["acta","Copa Cantera · Acta pendiente"]]){
 const t=await createOpen(db,u.id,{gameId:g.id,name,seasonName:"Revisión de capitanías",slots:4,bestOf:3,confirmFive:false,registrationClosesAt:new Date(Date.now()+86400000),checkinClosesAt:new Date(Date.now()+172800000),startsAt:new Date(Date.now()+259200000),regulation:"Bases particulares de esta edición de ensayo.",timezone:"Europe/Madrid"});
 const regs=[];for(const c of clubs)regs.push(await registerClub(db,{tournamentId:t.id,clubId:c.id}));
 meta[key]="/valorant/torneos/"+t.slug;if(key==="completo")continue;
 await freezeRosters(db,t.id);for(const r of regs.slice(0,key==="acta"?4:3))await checkIn(db,{registrationId:r.id});
 if(key==="acta"){await generateBracket(db,t.id,{at:new Date(+t.checkinClosesAt+1)});const [m]=await db.select().from(s.matches).where(eq(s.matches.tournamentId,t.id)).orderBy(asc(s.matches.round));await startMatch(db,m.id);await reportResult(db,{matchId:m.id,clubId:regs.find(r=>r.id===m.regAId)!.clubId,scoreA:2,scoreB:1});meta.acta="/partidos/"+m.id;}
}
writeFileSync(".data/fix-escenas.json",JSON.stringify(meta));}
fixtures().finally(()=>db.$client.end());

