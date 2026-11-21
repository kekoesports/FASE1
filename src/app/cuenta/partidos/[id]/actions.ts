"use server";
import { currentUser } from "@/lib/auth";
import { getDb } from "@/db";
import { readRoom, sendToRoom } from "@/lib/match-chat";
export async function refreshRoom(id: number, before?: number) {
  const p = (await currentUser())?.player;
  if (
    !p ||
    !Number.isSafeInteger(id) ||
    (before !== undefined && !Number.isSafeInteger(before))
  )
    return null;
  return readRoom(getDb(), p.id, id, before);
}
export async function postMessage(
  id: number,
  key: string,
  request: string,
  body: string,
) {
  const p = (await currentUser())?.player;
  if (
    !p ||
    !Number.isSafeInteger(id) ||
    typeof body !== "string" ||
    typeof request !== "string"
  )
    return "Inicia sesión con un jugador del cruce.";
  return sendToRoom(getDb(), p.id, id, key, request, body);
}
