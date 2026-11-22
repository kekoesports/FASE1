import {beforeAll, afterAll,expect,it} from "vitest";
import { freshDb } from "./helpers";
import type { DB } from "@/db";
import { users,players,creatorProfiles } from "@/db/schema";
import {leaveSignature, moderateSignature, readSignatures} from "@/lib/guestbook";
let db:DB;
beforeAll(async()=>{db=await freshDb();});
afterAll(async()=>{await db?.$client.end()});
async function profile(nick:string,minor=false,member=true) {
  const [account]=await db.insert(users).values({email:nick+"@firmas.test",passwordHash:"unused"}).returning();
  const [player]=await db.insert(players).values({nick,userId:account.id,isMinor:minor}).returning();
  if(member)await db.insert(creatorProfiles).values({userId:account.id,channel:"https://example.test/"+nick,status:"approved",followers:200,proposal:"Competiciones"});
  return {user:account.id,id:player.id,nick};
}
it("solo el titular puede aprobar o retirar; un doble envío simultáneo conserva una sola firma",async()=>{
  const owner=await profile("PerfilFirmas"),writer=await profile("FirmaAdulta"),minor=await profile("FirmaMenor",true),visitor=await profile("SinAcceso",false,false);
  const message="Buena suerte en el Open.";
  for(const [actor,target] of [[minor,owner],[owner,minor],[owner,owner],[visitor,owner]])expect(await leaveSignature(db,actor.user,target.nick,message)).toContain("no puede");
  await Promise.all([leaveSignature(db,writer.user,owner.nick,message),leaveSignature(db,writer.user,owner.nick,message)]);
  expect(await readSignatures(db,owner.id,"approved")).toHaveLength(0);
  const queue=await readSignatures(db,owner.id,"pending");
  expect(queue).toHaveLength(1);
  expect(await moderateSignature(db,writer.user,owner.nick,queue[0].id,"approved")).toBe(false);
  expect(await moderateSignature(db,owner.user,owner.nick,queue[0].id,"approved")).toBe(true);
  expect(await readSignatures(db,owner.id,"approved")).toHaveLength(1);
  expect(await moderateSignature(db,owner.user,owner.nick,queue[0].id,"hidden")).toBe(true);
  expect(await readSignatures(db,owner.id,"approved")).toHaveLength(0);
});
