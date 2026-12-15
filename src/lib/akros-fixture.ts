import { and, eq, desc, sql } from "drizzle-orm";
import { getDb } from "@/db";
import { games, clubs, tournaments, registrations, registrationRoster, matches, serverRooms } from "@/db/schema";
import { isCreatorDemo } from "./creator-demo";
import { randomUUID } from "node:crypto";
export async function ensureAkrosFixture(recovery=false){
 if(!isCreatorDemo())throw Error("Requiere la base local del piloto.");
 const db=getDb();
 return db.transaction(async tx=>{
 const slug=recovery?"scrim-akros-brisa-korvax-regreso":"scrim-akros-brisa-korvax";
 await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${slug}))`);
 const [exists]=await tx.select().from(tournaments).where(eq(tournaments.slug,slug));
 if(exists){const [fixture]=await tx.select({id:matches.id}).from(matches).where(eq(matches.tournamentId,exists.id));return fixture.id}
 const [game]=await tx.select().from(games).where(eq(games.slug,"counter-strike-2"));
 const now=new Date();
 const [edition]=await tx.insert(tournaments).values({gameId:game.id,slug,name:recovery?"Scrim de reconexión · Brisa–KORVAX":"Scrim de integridad · Brisa–KORVAX",startsAt:now,registrationClosesAt:now,checkinClosesAt:now,slots:2,bestOf:1,status:"live",points:{},confirmFive:true}).returning();
 const sides=[];
 for(const name of ["Brisa Esports","KORVAX"]){
 const [club]=await tx.select().from(clubs).where(eq(clubs.name,name));
 const regs=await tx.select({r:registrations}).from(registrations).innerJoin(tournaments,eq(registrations.tournamentId,tournaments.id)).where(and(eq(registrations.clubId,club.id),eq(tournaments.gameId,game.id))).orderBy(desc(registrations.id));
 const src=regs.find(({r})=>r.starterIds?.length===5)?.r;
 if(!src?.starterIds)throw Error("Faltan cinco titulares de "+name);
 const ids=src.starterIds;
 const [r]=await tx.insert(registrations).values({tournamentId:edition.id,clubId:club.id,starterIds:ids,status:"checked_in",checkedInAt:now}).returning();
 await tx.insert(registrationRoster).values(ids.map(playerId=>({registrationId:r.id,playerId,role:"starter" as const})));
 sides.push({r:r.id,ids,steam:ids.map(id=>String(76561198000000000n+BigInt(id)))});
 }
 const [a,b]=sides;
 const pool=["Ancient","Anubis","Dust II","Inferno","Nuke","Overpass","Mirage"];
 const [m]=await tx.insert(matches).values({tournamentId:edition.id,round:1,position:1,bestOf:1,regAId:a.r,regBId:b.r,status:"live",scheduledAt:now,prep:{a:a.r,b:b.r,lineups:{[a.r]:a.ids,[b.r]:b.ids},pool,veto:pool.slice(0,6).map((map,i)=>({reg:i%2?b.r:a.r,map,action:"ban"}))}}).returning();
 await tx.insert(serverRooms).values({matchId:m.id,lease:randomUUID(),address:"192.0.2.20:27015",teamA:a.steam,teamB:b.steam,online:[...a.steam,...b.steam],maps:["de_mirage"],activeMap:"de_mirage",state:"ready",deadline:now,observed:now,demo:true});
 return m.id;
 });
}
