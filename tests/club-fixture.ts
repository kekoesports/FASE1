import { eq, and } from "drizzle-orm";
import type { DB } from "../src/db";
import * as s from "../src/db/schema";
import { checkIn, freezeRosters, generateBracket, registerClub } from "../src/lib/competition";
import { prepareMatch } from "../src/lib/room-prep";
import { hashPassword } from "../src/lib/password";
import { randomBytes } from "node:crypto";

export async function clubFixture(db:DB, password:string) {
  const [game] = await db.select().from(s.games).where(eq(s.games.slug,"counter-strike-2"));
  const [lol] = await db.select().from(s.games).where(eq(s.games.slug,"league-of-legends"));
  const [rule] = await db.select().from(s.rules).where(and(eq(s.rules.gameId,game.id),eq(s.rules.status,"published")));
  const passwordHash=await hashPassword(password);
  async function team(name:string, tag:string, prefix:string) {
    const [club]=await db.insert(s.clubs).values({name,tag,slug:tag==="KVX"?"korvax":"brisa-esports-demo",admission:"approved"}).returning();
    const ids:number[]=[];
    for(const [i,suffix] of ["Vela","Faro","Cabo","Duna","Proa","Luz","Mar","Coach","Relevo","Academia"].entries()){
      const nick=prefix+"_"+suffix;
      const [u]=await db.insert(s.users).values({email:nick.toLowerCase()+"@roles.test",passwordHash}).returning();
      const [p]=await db.insert(s.players).values({nick,userId:u.id,mainGameId:game.id}).returning();
      await db.insert(s.clubMembers).values({clubId:club.id,playerId:p.id,gameId:i===9?lol.id:game.id,role:i===0||i===9?"captain":"player"});
      if(i<7) await db.insert(s.gameLinks).values(["steam","twitter"].map(provider=>({
        playerId:p.id,provider,subject:"qa:"+p.id,label:"QA "+nick
      })));
      ids.push(p.id);
    }
    await db.insert(s.invites).values({clubId:club.id,gameId:game.id,email:prefix.toLowerCase()+"-privado@roles.test",token:randomBytes(16).toString("hex"),expiresAt:new Date(Date.now()+86400000)});
    return {club:club.id,ids};
  }
  const brisa=await team("Brisa Esports","BRS","Brisa"),kvx=await team("KORVAX","KVX","KVX");
  async function cup(open:boolean) {
    const time=Date.now(), day=86400000;
    const [t]=await db.insert(s.tournaments).values({
      gameId:game.id,slug:open?"control-asistencia":"duelo-de-clubes",name:open?"Control de asistencia":"Duelo de clubes",
      registrationClosesAt:new Date(time-day),checkinClosesAt:new Date(time+(open?day:-60000)),startsAt:new Date(time+2*day),
      slots:2,points:{},status:"registration",rulesId:rule.id,confirmFive:true
    }).returning();
    const regs:number[]=[];
    for(const side of [brisa,kvx]){
      const reg=await registerClub(db,{clubId:side.club,tournamentId:t.id,starterIds:side.ids.slice(0,5),benchIds:side.ids.slice(5,7),now:new Date(time-2*day)});
      regs.push(reg.id);
    }
    await freezeRosters(db,t.id);
    if(!open){
      for(const registrationId of regs) await checkIn(db,{registrationId,at:new Date(time-120000)});
      await generateBracket(db,t.id);
    }
    return {t,regs};
  }
  const live=await cup(false),check=await cup(true);
  for(const [index,side] of [brisa,kvx].entries()){
    const [m]=await db.select().from(s.matches).where(eq(s.matches.tournamentId,live.t.id));
    await prepareMatch(db,side.ids[0],{id:m.id,version:m.version,op:"lineup",reg:live.regs[index],values:side.ids.slice(0,5).map(String),coach:side.ids[7]});
  }
  const [match]=await db.select().from(s.matches).where(eq(s.matches.tournamentId,live.t.id));
  return {game,brisa,kvx,live,check,match};
}
