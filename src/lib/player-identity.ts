import { and, eq, inArray, sql } from "drizzle-orm";
import { gameLinks, players } from "@/db/schema";
import type { MemberDB } from "./membership";
import { DomainError } from "./competition";

export function requiredAccounts(game: string) {
  if (game === "counter-strike-2") return ["steam", "twitter"];
  if (game === "valorant" || game === "league-of-legends") return ["riot", "twitter"];
  return [];
}
export const accountNames: Record<string,string> = { steam:"Steam", riot:"Riot ID", twitter:"X / Twitter" };

export async function rosterIdentity(db: MemberDB, game: string, ids: number[]) {
  if (!ids.length || !requiredAccounts(game).length) return [];
  const people = await db.select({id:players.id,nick:players.nick}).from(players).where(inArray(players.id,ids));
  const links = await db.select({player:gameLinks.playerId,provider:gameLinks.provider}).from(gameLinks)
    .where(and(inArray(gameLinks.playerId,ids),inArray(gameLinks.provider,requiredAccounts(game))));
  return people.map(p=>({...p,missing:requiredAccounts(game).filter(provider=>!links.some(l=>l.player===p.id && l.provider===provider)).map(k=>accountNames[k])}));
}

export async function publicAccounts(db: MemberDB, id: number) {
  return db.select({provider:gameLinks.provider,label:gameLinks.label,demo:sql<boolean>`${gameLinks.subject} like 'demo:%'`}).from(gameLinks)
    .where(and(eq(gameLinks.playerId,id),eq(gameLinks.publicLabel,true))).orderBy(gameLinks.provider);
}

export async function requireRosterIdentity(db: MemberDB, game: string, ids: number[]) {
  const pending=(await rosterIdentity(db,game,ids)).filter(p=>p.missing.length);
  if(pending.length)throw new DomainError("IDENTITY","Cuentas pendientes: "+pending.map(p=>p.nick+" ("+p.missing.join(" y ")+")").join(", ")+".");
}
