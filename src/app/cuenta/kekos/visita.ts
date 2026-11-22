"use server";
import { currentUser } from "@/lib/auth";
import { creditVisit } from "@/lib/kekos";
import { getDb } from "@/db";
export async function registerVisit() {
  const user = await currentUser();
  return user?.player ? creditVisit(getDb(), user.player.id) : false;
}
