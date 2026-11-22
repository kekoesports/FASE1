"use server";
import { and, eq, isNull, lte } from "drizzle-orm";
import { currentUser } from "@/lib/auth";
import { getDb } from "@/db";
import { notifications } from "@/db/schema";
import { playerInbox } from "@/lib/player-inbox";

export async function refreshInbox(through?:number) {
  const u=await currentUser();
  if(!u?.player) return null;
  if(through && Number.isSafeInteger(through))
    await getDb().update(notifications).set({readAt:new Date()}).where(and(eq(notifications.playerId,u.player.id),isNull(notifications.readAt),lte(notifications.id,through)));
  return playerInbox(u.player.id);
}
