// La interfaz da de alta la edición. Este adaptador juega los encuentros en la base local de QA.
import {reserveHost,sampleHost} from "../../src/lib/cs2-host";
import {escalatePendingResults} from "../../src/lib/jobs";
import {prepareMatch,vetoOrder,editionPool} from "../../src/lib/room-prep";
import assert from "node:assert/strict";
import {eq,and,asc} from "drizzle-orm";
import {createDb} from "../../src/db";
import * as s from "../../src/db/schema";
import {registerClub,freezeRosters,checkIn,generateBracket,reportResult,confirmProposal,correctResult,openDispute,resolveDispute,startMatch,computeStandings,publishStandings} from "../../src/lib/competition";
const [slug,countText]=process.argv.slice(2),count=Number(countText);
const url=new URL(process.env.DATABASE_URL!);
if(!["127.0.0.1","localhost"].includes(url.hostname)||!/^\/fase1_qa\w*_e2e$/.test(url.pathname))throw Error("Solo QA local");
const db=createDb(url.href);
try{
 const [t]=await db.select().from(s.tournaments).where(eq(s.tournaments.slug,slug));
 const [admin]=await db.select().from(s.users).where(eq(s.users.role,"admin"));
 assert(t.name.startsWith("QA ")&&t.status==="registration"&&count===t.slots);
 const entries:(typeof s.registrations.$inferSelect)[]=[];for(let i=0;i<count+1;i++){
  // Los clubes inscritos en la primera jornada vuelven a la segunda.
  const slugClub="qa-s"+t.seasonId+"-"+i;
  const [previous]=await db.select().from(s.clubs).where(eq(s.clubs.slug,slugClub));
  if(previous&&i<count){
   entries.push(await registerClub(db,{tournamentId:t.id,clubId:previous.id}));continue;
  }
  const [c]=await db.insert(s.clubs).values({name:"Equipo "+(i+1)+" · "+t.name,slug:i===count?"qa-extra-"+t.id:slugClub,tag:"Q"+i,admission:"approved"}).returning();
  const ps=await db.insert(s.players).values(Array.from({length:5},(_,j)=>({nick:"qa"+t.id+"_"+i+"_"+j}))).returning();
  await db.insert(s.clubMembers).values(ps.map((p,j)=>({clubId:c.id,gameId:t.gameId,playerId:p.id,role:j?"player" as const:"captain" as const})));
  if(i===count){await assert.rejects(registerClub(db,{tournamentId:t.id,clubId:c.id}),/plazas/);break;}
  entries.push(await registerClub(db,{tournamentId:t.id,clubId:c.id,starterIds:ps.map(p=>p.id)}));
 }
 await assert.rejects(checkIn(db,{registrationId:entries[0].id}));await freezeRosters(db,t.id);
 await assert.rejects(checkIn(db,{registrationId:entries[0].id,at:new Date(+t.checkinClosesAt+1)}),/cerrado/);
 for(const r of entries)await checkIn(db,{registrationId:r.id,at:t.checkinClosesAt});
 await generateBracket(db, t.id, {at:new Date(t.checkinClosesAt.getTime()+1)});
 let maps:string[]=[];
 const midpoint=Math.floor((t.format==="single"?count-1:t.format==="gsl"?6:7)/2);
 let played=0;const win=Math.ceil(t.bestOf/2);
 while(true){
  const [m]=await db.select().from(s.matches).where(and(eq(s.matches.tournamentId,t.id),eq(s.matches.status,"scheduled"))).orderBy(asc(s.matches.round),asc(s.matches.position));
  if(!m)break;
  const a=entries.find(r=>r.id===m.regAId)!,b=entries.find(r=>r.id===m.regBId)!;
  if(!played||played===2){
   const caps=[];for(const entry of [a,b]){const [cap]=await db.select().from(s.clubMembers).where(and(eq(s.clubMembers.clubId,entry.clubId),eq(s.clubMembers.role,"captain")));caps.push(cap.playerId);}
   for(let i=0;i<6;i++){const reg=i%2?b.id:a.id;await prepareMatch(db,caps[i%2],{id:m.id,reg,version:m.version+i,op:"veto",values:[editionPool[i]]});}
   const [updated]=await db.select().from(s.matches).where(eq(s.matches.id,m.id));maps=vetoOrder(updated).map(x=>x.name);assert.equal(new Set(maps).size,t.bestOf);
   if(played===2){
    for(const [i,r] of [a,b].entries()){
     const starters=await db.select().from(s.registrationRoster).where(and(eq(s.registrationRoster.registrationId,r.id),eq(s.registrationRoster.role,"starter")));
     await prepareMatch(db,caps[i],{id:m.id,reg:r.id,version:updated.version+i,op:"lineup",values:starters.map(x=>String(x.playerId))});
    }
    const now=new Date();const server=await db.transaction(tx=>reserveHost(tx,m.id,"192.0.2.92:27015",true,now));assert(server);
    const online=[...server.teamA,...server.teamB.slice(1)];for(let sec=30;sec<900;sec+=30){const sample=new Date(+now+sec*1000);assert.equal(await sampleHost(db,server.lease,online,sample,sample),"joining");}
    for(let i=0;i<2;i++)assert.equal(await sampleHost(db,server.lease,online,server.deadline,server.deadline),"forfeit_b");
    const [official]=await db.select().from(s.matches).where(eq(s.matches.id,m.id));assert.equal(official.winnerRegId,a.id);played++;continue;
   }
  }
  await startMatch(db,m.id);
  if(played===0||played===midpoint){
   const outsider=entries.find(r=>r.id!==a.id&&r.id!==b.id)!;
   await assert.rejects(reportResult(db,{matchId:m.id,clubId:outsider.clubId,scoreA:win,scoreB:0}),/partido|equipo|club/i);
   await assert.rejects(reportResult(db,{matchId:m.id,clubId:a.clubId,scoreA:1,scoreB:1}));
   await Promise.all([reportResult(db,{matchId:m.id,clubId:a.clubId,scoreA:win,scoreB:0}),reportResult(db,{matchId:m.id,clubId:b.clubId,scoreA:0,scoreB:win})]);
   const [d]=await db.select().from(s.disputes).where(eq(s.disputes.matchId,m.id));assert(d);await resolveDispute(db,{disputeId:d.id,scoreA:win,scoreB:0,actorId:admin.id,resolution:"Se contrasta el acta del piloto."});
   if(played===midpoint)await correctResult(db,{matchId:m.id,scoreA:0,scoreB:win,actorId:admin.id,reason:"Corrección en el ecuador de la edición, antes del siguiente cruce."});
  }else{
   const p=await reportResult(db,{matchId:m.id,clubId:a.clubId,scoreA:win,scoreB:0});
   assert("proposalId" in p);
   if(played===1){
    await escalatePendingResults(db,new Date(Date.now()+16*60000));await escalatePendingResults(db,new Date(Date.now()+16*60000));
    assert.equal((await db.select().from(s.tickets).where(eq(s.tickets.requestKey,"acta-vencida:"+p.proposalId))).length,1);
    const [pending]=await db.select().from(s.matches).where(eq(s.matches.id,m.id));assert.equal(pending.status,"live");assert.equal(pending.winnerRegId,null);
   }
   await confirmProposal(db,{proposalId:p.proposalId,clubId:b.clubId});
   if(played===1)await correctResult(db,{matchId:m.id,scoreA:0,scoreB:win,actorId:admin.id,reason:"Corrección simulada antes de jugar el siguiente cruce."});
  }
  if(++played>40)throw Error("El cuadro no termina");
 }
 const [end]=await db.select().from(s.tournaments).where(eq(s.tournaments.id,t.id));assert.equal(end.status,"finished");
 const all=await db.select().from(s.matches).where(eq(s.matches.tournamentId,t.id));
 assert.equal(played,t.format==="single"?count-1:t.format==="gsl"?6:7);
 assert.equal(all.length-played,t.format==="single"?2**Math.ceil(Math.log2(count))-count:0);
 const standings=await computeStandings(db,t.seasonId!);assert.equal(standings.length,count);
 for(const row of standings)assert.equal(row.total,row.breakdown.reduce((sum,b)=>sum+b.points,0));
 if(process.argv.includes("--dos-jornadas"))assert.equal(standings.filter(r=>r.breakdown.length===2).length,8);
 await publishStandings(db,t.seasonId!,admin.id);
 console.log(JSON.stringify({slug,correccionEnSerie:midpoint+1,walkover:true,actaVencida:true,reclamacion:true,correccion:true,season:t.seasonId,leader:standings[0].clubName,maps,played,byes:all.length-played,format:t.format,count,bestOf:t.bestOf}));
}finally{await db.$client.end();}
