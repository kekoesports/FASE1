import {afterAll,beforeAll,expect,it} from "vitest";
import {eq} from "drizzle-orm";
import {randomUUID} from "node:crypto";
import {freshDb} from "./helpers";
import {clubFixture} from "./club-fixture";
import type {DB} from "@/db";
import {clubMembers,registrations,users,matches} from "@/db/schema";
import {asCaptain} from "@/lib/captain-scope";
import {readRoom,roomKey,sendToRoom} from "@/lib/match-chat";
import {checkIn} from "@/lib/competition";
import {prepareMatch} from "@/lib/room-prep";

let db:DB;
let f:Awaited<ReturnType<typeof clubFixture>>;
beforeAll(async()=>{db=await freshDb();f=await clubFixture(db,randomUUID());});
afterAll(async()=>{await db?.$client.end();});

it("solo cada capitanía activa de CS2 confirma su club",async()=>{
  for(const [i,team] of [f.brisa,f.kvx].entries()){
    const registrationId=f.check.regs[i];
    const confirm=(playerId:number)=>asCaptain(db,{playerId,clubId:team.club,gameId:f.game.id},
      tx=>checkIn(tx,{registrationId}));
    for(const id of [...team.ids.slice(1), (i?f.brisa:f.kvx).ids[0]])
      await expect(confirm(id)).rejects.toMatchObject({code:"ACCESS"});
    const [before]=await db.select().from(registrations).where(eq(registrations.id,registrationId));
    expect(before.status).toBe("registered");
    expect((await confirm(team.ids[0])).status).toBe("checked_in");
  }
});

it("la conversación es común y la edición del quinteto es exclusiva del equipo",async()=>{
  const {match,brisa,kvx,live}=f;
  const room=await readRoom(db,brisa.ids[0],match.id);
  const key=roomKey(room!.room);
  expect(await sendToRoom(db,brisa.ids[1],match.id,key,randomUUID(),"Listos")).toBeNull();
  for(const team of [brisa,kvx]){
    for(const id of team.ids.slice(0,8))
      expect((await readRoom(db,id,match.id))?.messages[0].body).toBe("Listos");
    for(const id of team.ids.slice(8)){
      expect(await readRoom(db,id,match.id)).toBeNull();
      expect(await sendToRoom(db,id,match.id,key,randomUUID(),"No autorizado")).toBeTruthy();
    }
  }
  const input={id:match.id,reg:live.regs[0],version:match.version,op:"lineup",values:brisa.ids.slice(0,5).map(String)};
  for(const id of [kvx.ids[0],brisa.ids[1],brisa.ids[5],brisa.ids[7],brisa.ids[9]])
    await expect(prepareMatch(db,id,input)).rejects.toMatchObject({code:"ACCESS"});
  await expect(prepareMatch(db,brisa.ids[0],{...input,coach:kvx.ids[7]})).rejects.toMatchObject({code:"COACH"});
  await prepareMatch(db,brisa.ids[0],{...input,coach:brisa.ids[8]});
  expect(await readRoom(db,brisa.ids[7],match.id)).toBeNull();
  expect(await sendToRoom(db,brisa.ids[7],match.id,key,randomUUID(),"Relevado")).toBeTruthy();
  expect((await readRoom(db,brisa.ids[8],match.id))?.room.ownReg).toBe(live.regs[0]);
});

it("la baja de un convocado impide alinearlo y elimina su acceso a la sala",async()=>{
  const {brisa,live}=f;
  const [m]=await db.select().from(matches).where(eq(matches.id,f.match.id));
  await db.update(clubMembers).set({leftAt:new Date()}).where(eq(clubMembers.playerId,brisa.ids[1]));
  expect(await readRoom(db,brisa.ids[1],m.id)).toBeNull();
  await expect(prepareMatch(db,brisa.ids[0],{id:m.id,version:m.version,reg:live.regs[0],op:"lineup",
    values:brisa.ids.slice(0,5).map(String)})).rejects.toMatchObject({code:"FIVE"});
});

it("un árbitro pierde la sala al retirarle el rol, incluso si conserva la referencia anterior",async()=>{
  const [staff]=await db.select().from(users).where(eq(users.role,"staff"));
  const actor={staffId:staff.id};
  const room=await readRoom(db,actor,f.match.id);
  expect(room).toBeTruthy();
  await db.update(users).set({role:"player"}).where(eq(users.id,staff.id));
  expect(await readRoom(db,actor,f.match.id)).toBeNull();
  expect(await sendToRoom(db,actor,f.match.id,roomKey(room!.room),randomUUID(),"Relevado")).toBeTruthy();
});
