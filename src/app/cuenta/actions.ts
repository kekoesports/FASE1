"use server";
import { and, eq, isNull } from "drizzle-orm";
import { getDb } from "@/db";
import { clubMembers } from "@/db/schema";
import { requireUser, back } from "@/lib/guard";
import { DomainError, reportResult, confirmProposal, openDispute, registerClub } from "@/lib/competition";

async function captainClub(clubId: number) {
  const u = await requireUser();
  if (!u.player) back("/cuenta", "error", "Tu cuenta no tiene perfil de jugador.");
  const [m] = await getDb().select().from(clubMembers).where(and(eq(clubMembers.playerId, u.player.id), eq(clubMembers.clubId, clubId), eq(clubMembers.role, "captain"), isNull(clubMembers.leftAt)));
  if (!m) back("/cuenta", "error", "Solo el capitán del club puede hacer esto.");
  return m;
}

async function run(fn: () => Promise<unknown>, okMsg: string, path = "/cuenta") {
  try { await fn(); } catch (e) {
    if (e instanceof DomainError) back(path, "error", e.message);
    throw e;
  }
  back(path, "ok", okMsg);
}

export async function reportAction(form: FormData) {
  const clubId = Number(form.get("clubId")); const matchId = Number(form.get("matchId"));
  await captainClub(clubId);
  await run(() => reportResult(getDb(), { matchId, clubId, scoreA: Number(form.get("scoreA")), scoreB: Number(form.get("scoreB")) }), "Resultado enviado. Falta que el rival lo confirme.");
}
export async function confirmAction(form: FormData) {
  const clubId = Number(form.get("clubId"));
  await captainClub(clubId);
  await run(() => confirmProposal(getDb(), { proposalId: Number(form.get("proposalId")), clubId }), "Resultado confirmado. Ya es oficial.");
}
export async function disputeAction(form: FormData) {
  const clubId = Number(form.get("clubId"));
  await captainClub(clubId);
  const reason = String(form.get("reason") ?? "").trim();
  if (reason.length < 10) back("/cuenta", "error", "Explica la reclamación en al menos 10 caracteres.");
  await run(() => openDispute(getDb(), { matchId: Number(form.get("matchId")), clubId, reason }), "Reclamación enviada al árbitro.");
}
export async function registerAction(form: FormData) {
  const clubId = Number(form.get("clubId")); const tournamentId = Number(form.get("tournamentId"));
  await captainClub(clubId);
  await run(() => registerClub(getDb(), { tournamentId, clubId }), "Club inscrito.", `/cuenta/inscribir/${tournamentId}`);
}
