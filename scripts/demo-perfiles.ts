import { eq } from "drizzle-orm";
import type { DB } from "../src/db";
import { auditLog, clubMembers, games, gameLinks, players } from "../src/db/schema";

// This fixture runs only in the isolated creator-cup preview.
export async function seedDemoProfiles(db:DB) {
  await db.transaction(async tx=>{
    const key="demo_competitor_profiles_v1";
    const [done]=await tx.select({id:auditLog.id}).from(auditLog).where(eq(auditLog.action,key)).limit(1);
    if(done)return;
    const roster=await tx.select({id:players.id,nick:players.nick,minor:players.isMinor,game:games.slug}).from(clubMembers)
      .innerJoin(players,eq(players.id,clubMembers.playerId)).innerJoin(games,eq(games.id,clubMembers.gameId));
    for(const p of roster){
      const cs=p.game==="counter-strike-2",provider=cs?"steam":"riot";
      await tx.insert(gameLinks).values([
        {playerId:p.id,provider,subject:"demo:"+provider+":"+p.id,label:cs?"Steam · F1-"+p.id:p.nick+"#F1",publicLabel:!p.minor},
        {playerId:p.id,provider:"twitter",subject:"demo:x:"+p.id,label:"@fase1_demo_"+p.id,publicLabel:!p.minor},
      ]).onConflictDoNothing();
    }
    await tx.insert(auditLog).values({action:key,entity:"demo"});
  });
}
