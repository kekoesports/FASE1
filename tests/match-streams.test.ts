import { afterAll, beforeAll, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { freshDb } from "./helpers";
import { clubMembers, clubs, creatorProfiles, games, matches, notifications, players, registrations, tournaments, users } from "@/db/schema";
import { changeStream, fixtureStreams, streamStatus } from "@/lib/match-streams";
import type { DB } from "@/db";

let db:DB, caster:number, home:number, away:number, regA:number, regB:number, cup:number;
beforeAll(async()=>{
  db=await freshDb();
  const [game]=await db.select().from(games).where(eq(games.slug,"valorant"));
  const [account,...captains]=await db.insert(users).values(["caster","cap-a","cap-b"].map(name=>({email:name+"@stream.test",passwordHash:"unused"}))).returning();
  caster=account.id;
  [home,away]=captains.map(c=>c.id);
  await db.insert(creatorProfiles).values({userId:caster,channel:"https://example.test/caster",status:"approved",followers:100,proposal:"Retransmisiones del torneo"});
  const now=new Date();
  const [t]=await db.insert(tournaments).values({slug:"test-stream",name:"Stream",gameId:game.id,slots:4,points:{},status:"live",startsAt:now,registrationClosesAt:now,checkinClosesAt:now}).returning();
  cup=t.id;
  const regs=[];
  for(const c of captains) {
    const nick="caster-test-"+c.id;
    const [p]=await db.insert(players).values({nick,userId:c.id}).returning();
    const [club]=await db.insert(clubs).values({slug:nick,name:nick,tag:"STR",admission:"approved"}).returning();
    await db.insert(clubMembers).values({playerId:p.id,gameId:game.id,role:"captain",clubId:club.id});
    const [r]=await db.insert(registrations).values({tournamentId:cup,clubId:club.id}).returning();
    regs.push(r.id);
  }
  [regA,regB]=regs;
});
afterAll(async()=>{await db?.$client.end()});
async function fixture(position:number){
  const [m]=await db.insert(matches).values({tournamentId:cup,round:1,position,regAId:regA,regBId:regB,bestOf:3,status:"scheduled"}).returning();
  return m.id;
}
const request=(id:number,user=caster)=>changeStream(db,user,id,{kind:"request",regA,regB});
async function current(id:number){const [r]=await fixtureStreams(db,id,regA,regB);return r.request}
it("exige canal verificado, dos votos de capitanías distintas y admite retirar el permiso",async()=>{
  const id=await fixture(1);
  expect((await request(id,home)).error).toBeTruthy();
  expect((await request(id)).ok).toBeTruthy();
  expect((await request(id)).error).toBeTruthy();
  const notes=await db.select().from(notifications).where(eq(notifications.kind,"stream_request"));
  expect(new Set(notes.map(n=>n.playerId)).size).toBe(2);
  const r=await current(id);
  const vote=(user:number,allow:boolean)=>changeStream(db,user,id,{kind:"vote",request:r.id,allow});
  expect((await vote(caster,true)).error).toBeTruthy();
  expect((await vote(home,true)).ok).toBeTruthy();
  expect((await vote(home,true)).error).toBeTruthy();
  expect(streamStatus(await current(id))).toBe("pending");
  expect((await vote(away,true)).ok).toBeTruthy();
  expect(streamStatus(await current(id))).toBe("approved");
  expect((await vote(home,false)).ok).toBeTruthy();
  expect(streamStatus(await current(id))).toBe("denied");
});
it("un rechazo cierra la solicitud y los permisos no pasan a otro cruce",async()=>{
  const id=await fixture(2);
  await request(id);
  const r=await current(id);
  await changeStream(db,away,id,{kind:"vote",request:r.id,allow:false});
  expect((await changeStream(db,home,id,{kind:"vote",request:r.id,allow:true})).error).toBeTruthy();
  await db.update(matches).set({regAId:regB,regBId:regA}).where(eq(matches.id,id));
  expect(await fixtureStreams(db,id,regB,regA)).toHaveLength(0);
  expect((await request(id)).error).toBeTruthy();
  await db.update(matches).set({status:"official"}).where(eq(matches.id,id));
  expect((await changeStream(db,caster,id,{kind:"request",regA:regB,regB:regA})).error).toBeTruthy();
});
