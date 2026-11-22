// La interfaz da de alta la edición. Este adaptador juega los encuentros en la base local de QA.
import assert from "node:assert/strict";
import {eq,and,asc} from "drizzle-orm";
import {createDb} from "../../src/db";
import * as s from "../../src/db/schema";
import {registerClub,freezeRosters,checkIn,generateBracket,reportResult,confirmProposal,correctResult,openDispute,resolveDispute,startMatch,computeStandings} from "../../src/lib/competition";
const [slug,countText]=process.argv.slice(2),count=Number(countText);
const url=new URL(process.env.DATABASE_URL!);
if(!["127.0.0.1","localhost"].includes(url.hostname)||!/^\/fase1_qa\w*_e2e$/.test(url.pathname))throw Error("Solo QA local");
const db=createDb(url.href);
try{
 const [t]=await db.select().from(s.tournaments).where(eq(s.tournaments.slug,slug));
 const [admin]=await db.select().from(s.users).where(eq(s.users.role,"admin"));
 assert(t.name.startsWith("QA ")&&t.status==="registration"&&count===t.slots);
 const entries=[];for(let i=0;i<count+1;i++){
  const [c]=await db.insert(s.clubs).values({name:"Equipo "+(i+1)+" · "+t.name,slug:"qa-"+t.id+"-"+i,tag:"Q"+i,admission:"approved"}).returning();
  const ps=await db.insert(s.players).values(Array.from({length:5},(_,j)=>({nick:"qa"+t.id+"_"+i+"_"+j}))).returning();
  await db.insert(s.clubMembers).values(ps.map((p,j)=>({clubId:c.id,gameId:t.gameId,playerId:p.id,role:j?"player" as const:"captain" as const})));
  if(i===count){await assert.rejects(registerClub(db,{tournamentId:t.id,clubId:c.id}),/plazas/);break;}
  entries.push(await registerClub(db,{tournamentId:t.id,clubId:c.id,starterIds:ps.map(p=>p.id)}));
 }
 await assert.rejects(checkIn(db,{registrationId:entries[0].id}));await freezeRosters(db,t.id);
 await assert.rejects(checkIn(db,{registrationId:entries[0].id,at:new Date(+t.checkinClosesAt+1)}),/cerrado/);
 for(const r of entries)await checkIn(db,{registrationId:r.id,at:t.checkinClosesAt});
 await generateBracket(db, t.id, {at:new Date(t.checkinClosesAt.getTime()+1)});
 let played=0;const win=Math.ceil(t.bestOf/2);
 while(true){
  const [m]=await db.select().from(s.matches).where(and(eq(s.matches.tournamentId,t.id),eq(s.matches.status,"scheduled"))).orderBy(asc(s.matches.round),asc(s.matches.position));
  if(!m)break;
  const a=entries.find(r=>r.id===m.regAId)!,b=entries.find(r=>r.id===m.regBId)!;
  await startMatch(db,m.id);
  if(played===0){
   await assert.rejects(reportResult(db,{matchId:m.id,clubId:a.clubId,scoreA:1,scoreB:1}));
   await Promise.all([reportResult(db,{matchId:m.id,clubId:a.clubId,scoreA:win,scoreB:0}),reportResult(db,{matchId:m.id,clubId:b.clubId,scoreA:0,scoreB:win})]);
   const [d]=await db.select().from(s.disputes).where(eq(s.disputes.matchId,m.id));assert(d);await resolveDispute(db,{disputeId:d.id,scoreA:win,scoreB:0,actorId:admin.id,resolution:"Se contrasta el acta del piloto."});
  }else{
   const p=await reportResult(db,{matchId:m.id,clubId:a.clubId,scoreA:win,scoreB:0});
   assert("proposalId" in p);await confirmProposal(db,{proposalId:p.proposalId,clubId:b.clubId});
   if(played===1)await correctResult(db,{matchId:m.id,scoreA:0,scoreB:win,actorId:admin.id,reason:"Corrección simulada antes de jugar el siguiente cruce."});
  }
  if(++played>40)throw Error("El cuadro no termina");
 }
 const [end]=await db.select().from(s.tournaments).where(eq(s.tournaments.id,t.id));assert.equal(end.status,"finished");
 const all=await db.select().from(s.matches).where(eq(s.matches.tournamentId,t.id));
 assert.equal(played,t.format==="single"?count-1:t.format==="gsl"?6:7);
 assert.equal(all.length-played,t.format==="single"?2**Math.ceil(Math.log2(count))-count:0);
 assert((await computeStandings(db,t.seasonId!)).length>0);
 console.log(JSON.stringify({slug,played,byes:all.length-played,format:t.format,count,bestOf:t.bestOf}));
}finally{await db.$client.end();}
