"use server";
import { roomAccess } from "@/lib/room-access";
import { getDb } from "@/db";
import { readRoom, sendToRoom } from "@/lib/match-chat";
export async function refreshRoom(id: number, before?: number) {
  const p = await roomAccess();
  if (
    !p ||
    !Number.isSafeInteger(id) ||
    (before !== undefined && !Number.isSafeInteger(before))
  )
    return null;
  return readRoom(getDb(), p.actor, id, before);
}
export async function postMessage(
  id: number,
  key: string,
  request: string,
  body: string,
) {
  const p = await roomAccess();
  if (
    !p ||
    !Number.isSafeInteger(id) ||
    typeof body !== "string" ||
    typeof request !== "string"
  )
    return "Inicia sesión con un jugador del cruce.";
  return sendToRoom(getDb(), p.actor, id, key, request, body);
}
