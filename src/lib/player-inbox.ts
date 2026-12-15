import { and, count, desc, eq, isNull } from "drizzle-orm";
import { getDb } from "@/db";
import { notifications } from "@/db/schema";

export async function playerInbox(id: number) {
  const db=getDb();
  const [rows,[total]]=await Promise.all([
    db.select().from(notifications).where(eq(notifications.playerId,id)).orderBy(desc(notifications.id)).limit(10),
    db.select({n:count()}).from(notifications).where(and(eq(notifications.playerId,id),isNull(notifications.readAt))),
  ]);
  return { unread:total.n, notes:rows.map(n=>({
    id:n.id,title:n.title,body:n.body,unread:!n.readAt,
    href:n.kind==="scrim_found"?"/matchmaking":n.kind==="checkin_open"?"/equipo#inscripcion-"+n.dedupeKey.split(":").at(-1):
      ["match_started","veto_turn","result_proposed","stream_request","dispute_resolved"].includes(n.kind)?"/partidos/"+Number(n.dedupeKey.split(":")[1]):"/cuenta#avisos",
  })) };
}
export type PlayerInbox = Awaited<ReturnType<typeof playerInbox>>;
