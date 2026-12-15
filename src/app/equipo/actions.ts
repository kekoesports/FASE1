"use server";
import { asCaptain } from "@/lib/captain-scope";
import {auditLog} from "@/db/schema";
import { claimInvite, attachMember } from "@/lib/club-access";
import { redirect } from "next/navigation";
import { z } from "zod";
import { randomBytes } from "node:crypto";
import { and, eq, gt, isNull } from "drizzle-orm";
import { getDb } from "@/db";
import {
  clubMembers,
  games,
  invites,
  registrations,
  tournaments,
} from "@/db/schema";
import { requireUser, back } from "@/lib/guard";

import { checkIn, DomainError } from "@/lib/competition";
async function captainWrite(playerId:number, clubId:number, gameId:number, work:Parameters<typeof asCaptain>[2]) {
  try {
    await asCaptain(getDb(),{playerId,clubId,gameId},work);
  } catch(e) {
    if(e instanceof DomainError) back("/equipo","error",e.message);
    throw e;
  }
}
async function player() {
  const u = await requireUser("/equipo");
  if (!u.player) back("/cuenta", "error", "Necesitas una cuenta de jugador.");
  return u.player;
}
export async function invite(f: FormData) {
  const p = await player(),
    gameId = Number(f.get("game")),
    clubId = Number(f.get("club"));
  const email = z
    .email()
    .max(200)
    .safeParse(
      String(f.get("email") ?? "")
        .trim()
        .toLowerCase(),
    );
  if (!email.success) back("/equipo", "error", "Indica el correo del jugador.");
  await captainWrite(p.id,clubId,gameId,tx=>tx
    .insert(invites)
    .values({
      gameId,
      clubId,
      email: email.data,
      token: randomBytes(16).toString("hex"),
      expiresAt: new Date(Date.now() + 7 * 86400000),
    }));
  back(
    "/equipo",
    "ok",
    "Invitación creada. Comparte el enlace con el jugador invitado.",
  );
}
export async function join(f: FormData) {
  const u = await requireUser("/equipo"),
    pid = u.player?.id;
  if (!pid) back("/equipo", "error", "Necesitas un perfil de jugador.");
  try {
    await getDb().transaction(async (tx) => {
      const i = await claimInvite(
        tx,
        String(f.get("token")).trim(),
        u.email.toLowerCase(),
        false,
      );
      await attachMember(tx, i.clubId, i.gameId, pid, "player");
    });
  } catch (e) {
    if (e instanceof DomainError) back("/equipo", "error", e.message);
    throw e;
  }
  back("/equipo", "ok", "Ya formas parte del equipo.");
}
export async function attendance(f: FormData) {
  const p = await player(),
    id = Number(f.get("registration"));
  const [row] = await getDb()
    .select({ r: registrations, t: tournaments, game: games.slug })
    .from(registrations)
    .innerJoin(tournaments, eq(tournaments.id, registrations.tournamentId))
    .innerJoin(games, eq(games.id, tournaments.gameId))
    .where(eq(registrations.id, id));
  const onEdition = row && f.get("origin") === "tournament" && f.get("step") === "checkin";
  function finish(kind: "ok" | "error", message: string): never {
    if (onEdition) redirect("/"+row.game+"/torneos/"+row.t.slug+"?"+kind+"="+encodeURIComponent(message)+"#check-in");
    return back("/equipo",kind,message);
  }
  if (!row) back("/equipo","error","Inscripción no disponible.");
  if (f.get("step") === "withdraw") {
    await captainWrite(p.id,row.r.clubId,row.t.gameId,async (tx) => {
      const [t] = await tx
        .select()
        .from(tournaments)
        .where(eq(tournaments.id, row.t.id))
        .for("update");
      if (!["registration", "checkin"].includes(t.status))
        back("/equipo", "error", "El cuadro ya está cerrado.");
      await tx
        .update(registrations)
        .set({ status: "withdrawn" })
        .where(eq(registrations.id, id));
    });
  } else {
    try {
      await asCaptain(getDb(),{playerId:p.id,clubId:row.r.clubId,gameId:row.t.gameId},tx=>checkIn(tx, { registrationId: id }));
    } catch (e) {
      if (e instanceof DomainError) finish("error", e.message);
      throw e;
    }
  }
  finish("ok", "Inscripción actualizada.");
}

export async function manageMember(f: FormData) {
  const p = await player(),
    club = Number(f.get("club")),
    game = Number(f.get("game"));
  if (f.get("token"))
    await captainWrite(p.id,club,game,tx=>tx
      .delete(invites)
      .where(
        and(
          eq(invites.token, String(f.get("token"))),
          eq(invites.clubId, club),
          eq(invites.gameId, game),
        ),
      ));
  else await captainWrite(p.id,club,game,async tx=>{
    const changed=await tx
      .update(clubMembers)
      .set({ leftAt: new Date() })
      .where(
        and(
          eq(clubMembers.id, Number(f.get("member"))),
          eq(clubMembers.role, "player"),
          eq(clubMembers.clubId, club),
          eq(clubMembers.gameId, game),
          isNull(clubMembers.leftAt),
        ),
      ).returning({member:clubMembers.id});
    if(changed.length)await tx.insert(auditLog).values({actorId:p.userId,entity:"club",entityId:club,action:"member_left",data:{membership:changed[0].member,game}});
  });
  back("/equipo", "ok", "Plantilla actualizada.");
}
