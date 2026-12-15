import {eq} from "drizzle-orm";
import type {DB} from "@/db";
import {auditLog,games,matches,tournaments} from "@/db/schema";
import {DomainError} from "./competition";
import {syncWeekly} from "./weekly";
export async function recordChampionsRounds(db:DB | Parameters<Parameters<DB["transaction"]>[0]>[0],matchId:number,a:number,b:number,actorId:number,editionId?:number){
 return db.transaction(async tx=>{
  const [m]=await tx.select().from(matches).where(eq(matches.id,matchId)).for("update");
  const high=Math.max(a,b),low=Math.min(a,b);
  const regulation=high===13 && low<=11;
  const overtime=high>=16 && (high-16)%3===0 && low>=high-4 && low<=high-2;
  if(!m?.officialAt || m.stage!=="league" || ![a,b].every(n=>Number.isInteger(n)&&n>=0&&n<1000) ||
    !(regulation||overtime) || (a>b)!==(m.regAId===m.winnerRegId))
    throw new DomainError("ROUNDS","Revisa las rondas de CS2 y el ganador del acta oficial.");
  const [edition]=await tx.select({format:tournaments.format,game:games.slug}).from(tournaments)
    .innerJoin(games,eq(tournaments.gameId,games.id)).where(eq(tournaments.id,m.tournamentId)).for("update",{of:tournaments});
  if(edition?.format!=="champions" || edition.game!=="counter-strike-2" || (editionId!==undefined && m.tournamentId!==editionId))
    throw new DomainError("ROUNDS","Selecciona un partido de liga de esta Champions de CS2.");
  if(m.roundsA===a && m.roundsB===b)return;
  await tx.update(matches).set({roundsA:a,roundsB:b}).where(eq(matches.id,m.id));
  await tx.insert(auditLog).values({actorId,action:"champions_rounds",entity:"match",entityId:m.id,data:{a,b}});
  await syncWeekly(tx,m.tournamentId);
 });
}