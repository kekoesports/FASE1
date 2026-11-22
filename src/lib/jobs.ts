import {expireHosts} from "./cs2-host";
import { and, eq, lte, asc, sql } from "drizzle-orm";
import type { DB } from "@/db";
import { matches, news,resultProposals,tickets,ticketPosts } from "@/db/schema";
import { startMatch } from "./competition";

/** Pasa a publicadas las noticias programadas cuya hora ha llegado. */
export async function publishDueNews(db: DB, now = new Date()) {
  const rows = await db.update(news).set({ status: "published", updatedAt: now })
    .where(and(eq(news.status, "scheduled"), lte(news.publishAt, now))).returning({ id: news.id });
  return rows.length;
}

/** Arranca los partidos cuya hora ha llegado. Los retenidos para emisión no se tocan. */
export async function startDueMatches(db: DB, now = new Date()) {
  await expireHosts(db,now);
  const due = await db.select({ id: matches.id }).from(matches).where(and(eq(matches.status, "scheduled"), lte(matches.scheduledAt, now),eq(matches.heldForBroadcast,false)));
  let started = 0;
  for (const m of due) if ((await startMatch(db, m.id, now)).started) started++;
  return started;
}

/** Guarda un único expediente por acta vencida. El resultado requiere ratificación. */
export async function escalatePendingResults(db:DB, now=new Date()){
  const due=await db.select({id:resultProposals.id}).from(resultProposals)
    .innerJoin(matches,eq(matches.id,resultProposals.matchId))
    .where(and(eq(matches.status,"live"),eq(resultProposals.status,"pending"),
      lte(resultProposals.createdAt,new Date(+now-15*60000)),
      sql`not exists(select 1 from ${tickets} where ${tickets.requestKey}='acta-vencida:'||${resultProposals.id}::text)`))
    .orderBy(asc(resultProposals.id)).limit(100);
  for(const {id} of due)await db.transaction(async tx=>{
    const [p]=await tx.select().from(resultProposals).where(eq(resultProposals.id,id));
    if(!p)return;
    const [m]=await tx.select().from(matches).where(eq(matches.id,p.matchId)).for("update");
    const [current]=await tx.select().from(resultProposals).where(eq(resultProposals.id,id));
    if(m?.status!=="live"||current?.status!=="pending")return;
    const [ticket]=await tx.insert(tickets).values({matchId:m.id,clubId:p.submittedByClubId,regA:m.regAId,regB:m.regBId,
      category:"competición",subject:"Acta pendiente de confirmar · partido "+m.id,urgent:true,requestKey:"acta-vencida:"+id}).onConflictDoNothing().returning();
    if(ticket)await tx.insert(ticketPosts).values({ticketId:ticket.id,writer:"club",body:"Aviso automático: han pasado quince minutos sin validación. Revisa el acta con las capitanías."});
  });
}
