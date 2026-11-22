"use server";
import {currentAgreement} from "@/lib/club-agreement";
import { and, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { registrations, games, matches, resultProposals, tournaments } from "@/db/schema";
import { requireRosterIdentity } from "@/lib/player-identity";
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
  await run(() => getDb().transaction(async tx=>{
    const [m]=await tx.select({status:matches.status}).from(matches).where(eq(matches.id,matchId)).for("update");
    if(m?.status!=="live")throw new DomainError("PHASE","El partido debe estar en juego para presentar el marcador.");
    await reportResult(tx, { matchId, clubId, scoreA: Number(form.get("scoreA")), scoreB: Number(form.get("scoreB")) });
  }), "Resultado enviado. Consulta el estado del acta en el partido.", "/partidos/"+matchId);
}
export async function confirmAction(form: FormData) {
  const clubId = Number(form.get("clubId"));
  const [proposal]=await getDb().select().from(resultProposals).where(eq(resultProposals.id,Number(form.get("proposalId"))));
  if(!proposal) back("/cuenta","error","Propuesta desconocida.");
  await captainClub(clubId,await matchGame(proposal.matchId));
  await run(() => confirmProposal(getDb(), { proposalId: Number(form.get("proposalId")), clubId }), "Resultado confirmado. Ya es oficial.", "/partidos/"+proposal.matchId);
}
export async function disputeAction(form: FormData) {
  const clubId = Number(form.get("clubId"));
  await captainClub(clubId,await matchGame(Number(form.get("matchId"))));
  const reason = String(form.get("reason") ?? "").trim();
  if (reason.length < 10) back("/cuenta", "error", "Explica la reclamación en al menos 10 caracteres.");
  const evidence=String(form.get("evidence")??"").trim();
  if(reason.length>3000 || evidence.length>2000) back("/cuenta","error","El texto supera el límite de la reclamación.");
  await run(() => openDispute(getDb(), { matchId: Number(form.get("matchId")), clubId, reason,evidence:evidence?[evidence]:[] }), "Reclamación enviada al árbitro.", "/partidos/"+Number(form.get("matchId")));
}
export async function registerAction(form: FormData) {
  const clubId = Number(form.get("clubId")); const tournamentId = Number(form.get("tournamentId"));
  const [t]=await getDb().select().from(tournaments).where(eq(tournaments.id,tournamentId));
  if(!t) back("/cuenta","error","Torneo desconocido.");
  await captainClub(clubId,t.gameId);
  const starterIds=form.getAll("starter").map(Number), benchIds=form.getAll("bench").map(Number);
  await run(() => getDb().transaction(async tx=>{
    const [existing]=await tx.select({status:registrations.status}).from(registrations)
      .where(and(eq(registrations.clubId,clubId),eq(registrations.tournamentId,tournamentId)));
    if(existing?.status!=="registered" && !await currentAgreement(tx,clubId))throw new DomainError("AGREEMENT","La capitanía debe firmar la normativa en la ficha del club antes de inscribirlo.");
    await registerClub(tx, { tournamentId, clubId,updateRoster:form.get("edit")==="1",benchIds,starterIds });
    const [g]=await tx.select({slug:games.slug}).from(games).where(eq(games.id,t.gameId));
    await requireRosterIdentity(tx,g.slug,[...starterIds,...benchIds]);
  }), "Club inscrito.", `/cuenta/inscribir/${tournamentId}`);
}
