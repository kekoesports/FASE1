import {expireHosts} from "./cs2-host";
import { and, eq, lte } from "drizzle-orm";
import type { DB } from "@/db";
import { matches, news } from "@/db/schema";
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
