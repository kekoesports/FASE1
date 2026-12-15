import {and,eq} from "drizzle-orm";
import {randomBytes} from "node:crypto";
import {writeFileSync} from "node:fs";
import {createDb} from "../src/db";
import * as s from "../src/db/schema";
import {previewDatabase,previewPassword,previewRoles} from "../src/lib/creator-demo";
import {hashPassword} from "../src/lib/password";

const db=createDb(previewDatabase);
try {
 const expired=await db.transaction(async tx=>{
  const [lol]=await tx.select().from(s.games).where(eq(s.games.slug,"league-of-legends"));
  const [cs]=await tx.select().from(s.games).where(eq(s.games.slug,"counter-strike-2"));
  const [old]=await tx.select().from(s.clubs).where(eq(s.clubs.slug,"brisa-esports-demo"));
  if(old)return;
  const [club]=await tx.insert(s.clubs).values({name:"Brisa Esports",slug:"brisa-esports-demo",tag:"BRS",admission:"approved",foundedOn:"2024-03-01"}).returning();
  for(const [i,role] of [previewRoles.brisaResponsable,previewRoles.brisaCapitan].entries()){
   const [user]=await tx.insert(s.users).values({email:role.email,passwordHash:hashPassword(previewPassword)}).returning();
   const [player]=await tx.insert(s.players).values({userId:user.id,nick:i?"Brisa_Vela":"Brisa_Norte",mainGameId:lol.id}).returning();
   await tx.insert(s.clubMembers).values({clubId:club.id,gameId:lol.id,playerId:player.id,role:i?"player":"captain"});
  }
  const token=randomBytes(16).toString("hex");
  await tx.insert(s.invites).values({clubId:club.id,gameId:cs.id,email:"caducada@brisa.copa.test",token,expiresAt:new Date(Date.now()-86400000)});
  return token;
 });
 if(expired)writeFileSync(".data/brisa-expired.local",expired);
}finally{await db.$client.end()}
