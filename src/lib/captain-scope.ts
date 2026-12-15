import { and, eq, isNull } from "drizzle-orm";
import type { DB } from "@/db";
import { clubs, clubMembers } from "@/db/schema";
import { DomainError } from "./competition";

type Tx = Parameters<Parameters<DB["transaction"]>[0]>[0];
type Scope = {playerId:number; clubId:number; gameId:number};

// Scope is derived from the session and the target game. Hold membership and
// admission until commit so revocation cannot race a previously opened form.
export function asCaptain<T>(db:DB, scope:Scope, work:(tx:Tx)=>Promise<T>) {
  return db.transaction(async tx=>{
    const [active]=await tx.select({id:clubMembers.id}).from(clubMembers)
      .innerJoin(clubs,eq(clubs.id,clubMembers.clubId))
      .where(and(eq(clubs.admission,"approved"),eq(clubMembers.clubId,scope.clubId),
        eq(clubMembers.playerId,scope.playerId),eq(clubMembers.gameId,scope.gameId),
        eq(clubMembers.role,"captain"),isNull(clubMembers.leftAt))).for("share");
    if(!active) throw new DomainError("ACCESS","Solo la capitanía activa de este club y juego puede hacerlo.");
    return work(tx);
  });
}
