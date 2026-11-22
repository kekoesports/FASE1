"use server";
import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { matches, resultProposals, tournaments } from "@/db/schema";
import { captainForGame } from "@/lib/pilot";
import { requireUser, back } from "@/lib/guard";
import { DomainError, reportResult, confirmProposal, openDispute, registerClub } from "@/lib/competition";

async function matchGame(matchId:number) {
  const [r]=await getDb().select({game:tournaments.gameId}).from(matches).innerJoin(tournaments,eq(tournaments.id,matches.tournamentId)).where(eq(matches.id,matchId));
  if(!r) back("/cuenta","error","Partido desconocido.");
  return r.game;
}
async function captainClub(clubId: number, gameId:number) {
  const u = await requireUser();
  if (!u.player) back("/cuenta", "error", "Tu cuenta no tiene perfil de jugador.");
  const m = await captainForGame(u.player.id,clubId,gameId);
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
  await captainClub(clubId,await matchGame(matchId));
  await run(() => reportResult(getDb(), { matchId, clubId, scoreA: Number(form.get("scoreA")), scoreB: Number(form.get("scoreB")) }), "Resultado enviado. Consulta el estado del acta en el partido.");
}
export async function confirmAction(form: FormData) {
  const clubId = Number(form.get("clubId"));
  const [proposal]=await getDb().select().from(resultProposals).where(eq(resultProposals.id,Number(form.get("proposalId"))));
  if(!proposal) back("/cuenta","error","Propuesta desconocida.");
  await captainClub(clubId,await matchGame(proposal.matchId));
  await run(() => confirmProposal(getDb(), { proposalId: Number(form.get("proposalId")), clubId }), "Resultado confirmado. Ya es oficial.");
}
export async function disputeAction(form: FormData) {
  const clubId = Number(form.get("clubId"));
  await captainClub(clubId,await matchGame(Number(form.get("matchId"))));
  const reason = String(form.get("reason") ?? "").trim();
  if (reason.length < 10) back("/cuenta", "error", "Explica la reclamación en al menos 10 caracteres.");
  const evidence=String(form.get("evidence")??"").trim();
  if(reason.length>3000 || evidence.length>2000) back("/cuenta","error","El texto supera el límite de la reclamación.");
  await run(() => openDispute(getDb(), { matchId: Number(form.get("matchId")), clubId, reason,evidence:evidence?[evidence]:[] }), "Reclamación enviada al árbitro.");
}
export async function registerAction(form: FormData) {
  const clubId = Number(form.get("clubId")); const tournamentId = Number(form.get("tournamentId"));
  const [t]=await getDb().select().from(tournaments).where(eq(tournaments.id,tournamentId));
  if(!t) back("/cuenta","error","Torneo desconocido.");
  await captainClub(clubId,t.gameId);
  await run(() => registerClub(getDb(), { tournamentId, clubId,updateRoster:form.get("edit")==="1",benchIds:form.getAll("bench").map(Number),starterIds:form.getAll("starter").map(Number) }), "Club inscrito.", `/cuenta/inscribir/${tournamentId}`);
}
