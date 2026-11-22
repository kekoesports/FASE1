import { createDb } from "../src/db";
import { runMigrations } from "./migrate";
import { seed } from "./seed";
import { and, eq } from "drizzle-orm";
import { users, players, games, clubMembers, clubs } from "../src/db/schema";
import { hashPassword } from "../src/lib/password";
const url = new URL(process.env.DATABASE_URL ?? "");
if (!["localhost","127.0.0.1"].includes(url.hostname) || !/^\/fase1_qa\w*_e2e$/.test(url.pathname)) throw Error("Se requiere PostgreSQL local de QA.");
const db=createDb(url.href);
try {
  await runMigrations(db);
  if ((await db.select({id:users.id}).from(users).limit(1)).length) throw Error("El seed requiere una base nueva.");
  await seed(db,{quiet:true});
  await db.transaction(async tx=>{
    const [game]=await tx.select().from(games).where(eq(games.slug,"valorant"));
    const [club]=await tx.select().from(clubs).where(eq(clubs.slug,"cierzo-gaming"));
    for(const nick of ["MarcoQA","NoaQA","RivalQA"]){
      const [account]=await tx.insert(users).values({email:nick.toLowerCase()+"@example.test",passwordHash:hashPassword("EnsayoLocalFASE1!")}).returning();
      if(nick==="RivalQA"){
        const [captain]=await tx.select().from(clubMembers).where(and(eq(clubMembers.clubId,club.id),eq(clubMembers.gameId,game.id),eq(clubMembers.role,"captain")));
        await tx.update(players).set({userId:account.id}).where(eq(players.id,captain.playerId));
      }else await tx.insert(players).values({nick,userId:account.id,isMinor:nick==="NoaQA",mainGameId:game.id});
    }
  });
}finally{await db.$client.end();}
