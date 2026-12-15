import {and,eq,isNull} from "drizzle-orm";
import {createDb} from "../src/db";
import * as s from "../src/db/schema";
import {previewDatabase} from "../src/lib/creator-demo";
import {registerClub,freezeRosters,checkIn,generateBracket,applyOfficialResult} from "../src/lib/competition";
import {recordChampionsRounds} from "../src/lib/champions-rounds";
import {championsTable} from "../src/lib/champions";

const db=createDb(previewDatabase);
const slug="champions-fase1-cs2-piloto";
try{
 await db.transaction(async tx=>{
  if((await tx.select().from(s.tournaments).where(eq(s.tournaments.slug,slug))).length)return;
  const [game]=await tx.select().from(s.games).where(eq(s.games.slug,"counter-strike-2"));
  const [admin]=await tx.select().from(s.users).where(eq(s.users.email,"organizacion@copa.test"));
  const [season]=await tx.insert(s.seasons).values({gameId:game.id,name:"Champions · Piloto CS2",year:2026}).returning();
  const date=(day:string)=>new Date(day+"T18:00:00Z");
  const [t]=await tx.insert(s.tournaments).values({gameId:game.id,seasonId:season.id,slug,name:"Champions FASE1 · Piloto CS2",format:"champions",status:"registration",slots:16,bestOf:3,registrationClosesAt:date("2026-10-01"),checkinClosesAt:date("2026-10-03"),startsAt:date("2026-10-04"),points:{"1":100,"2":70,"3":45,"5":20,"9":10,"13":5}}).returning();
  const known=["brisa-esports-demo","korvax","melilla-titans","atlas-five","oxygen-gaming"];
  const names=["Acero Norte","Pulso Ebro","Delta Rojo","Faro Cobalto","Vector Sur","Nexo Cierzo","Orbital Levante","Costa Violeta","Rayo Silente","Lince Dorado","Bosque Ámbar"];
  const seeds:number[]=[];
  for(let i=0;i<16;i++){
   const [club]=i<known.length?await tx.select().from(s.clubs).where(eq(s.clubs.slug,known[i])):await tx.insert(s.clubs).values({name:names[i-known.length],tag:"C"+(i+1),slug:"cs2-champions-"+(i+1),admission:"approved"}).returning();
   const members=await tx.select().from(s.clubMembers).where(and(eq(s.clubMembers.gameId,game.id),eq(s.clubMembers.clubId,club.id),isNull(s.clubMembers.leftAt))).orderBy(s.clubMembers.id);
   for(let j=members.length;j<5;j++){
    const [p]=await tx.insert(s.players).values({nick:"CH_"+club.tag+"_"+["Vega","Risco","Sal","Niebla","Luz"][j],mainGameId:game.id}).returning();
    const [m]=await tx.insert(s.clubMembers).values({clubId:club.id,gameId:game.id,playerId:p.id,role:j===0?"captain":"player"}).returning();members.push(m);
   }
   const reg=await registerClub(tx,{tournamentId:t.id,clubId:club.id,starterIds:members.slice(0,5).map(m=>m.playerId),now:date("2026-09-30")});seeds.push(reg.id);
  }
  await freezeRosters(tx,t.id,date("2026-10-02"));for(const id of seeds)await checkIn(tx,{registrationId:id,at:date("2026-10-03")});
  await generateBracket(tx,t.id,{at:date("2026-10-04")});
  const fixtures=()=>tx.select().from(s.matches).where(eq(s.matches.tournamentId,t.id)).orderBy(s.matches.round,s.matches.position);
  for(let round=1;round<=8;round++){
   for(const m of (await fixtures()).filter(m=>m.round===round)){
    if(!m.regAId||!m.regBId)throw Error("Falta un rival");
    const brisa=seeds[0], brisaPlays=[m.regAId,m.regBId].includes(brisa);
    const aWins=brisaPlays?(round>4||round%2===0)===(m.regAId===brisa):(m.round+m.position)%3!==0;
    const max=round<=4?1:2,min=round<=4?0:(round+m.position)%2;
    await applyOfficialResult(tx,{matchId:m.id,actorId:admin.id,scoreA:aWins?max:min,scoreB:aWins?min:max,reason:"Piloto local · resultado simulado"});
    if(round<=4){const losingRounds=5+(round*2+m.position)%7;await recordChampionsRounds(tx,m.id,aWins?13:losingRounds,aWins?losingRounds:13,admin.id);}
   }
  }
  const ms=await fixtures();const table=championsTable(ms,seeds);
  if(ms.length!==43||ms.some(m=>!m.officialAt)||table.some(t=>t.wins+t.losses!==4))throw Error("Piloto incompleto");
  console.log("Edición",t.id,"Brisa en liga",table.findIndex(x=>x.reg===seeds[0])+1,"Final",ms.at(-1)?.scoreA,ms.at(-1)?.scoreB);
 });
}finally{await db.$client.end()}
