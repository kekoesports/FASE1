"use server";
import { randomBytes } from "node:crypto";
import { and, eq, gt, isNull } from "drizzle-orm";
import { getDb } from "@/db";
import {
  clubs,
  clubMembers,
  games,
  invites,
  registrations,
  tournaments,
} from "@/db/schema";
import { requireUser, back } from "@/lib/guard";
import { captainForGame } from "@/lib/pilot";
import { checkIn, DomainError } from "@/lib/competition";
async function player() {
  const u = await requireUser("/equipo");
  if (!u.player) back("/cuenta", "error", "Necesitas una cuenta de jugador.");
  return u.player;
}
export async function newClub(f: FormData) {
  const p = await player(),
    gameId = Number(f.get("game")),
    name = String(f.get("name") ?? "").trim(),
    tag = String(f.get("tag") ?? "")
      .trim()
      .toUpperCase();
  if (!name || name.length > 80 || !/^[A-Z0-9]{2,5}$/.test(tag))
    back("/equipo", "error", "Elige nombre y siglas de 2 a 5 caracteres.");
  await getDb().transaction(async (tx) => {
    const [g] = await tx.select().from(games).where(eq(games.id, gameId));
    if (!g?.visible) back("/equipo", "error", "Juego no disponible.");
    const slug =
      name
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/[^a-z0-9]+/g, "-")
        .slice(0, 46) +
      "-" +
      randomBytes(4).toString("hex");
    const [club] = await tx
      .insert(clubs)
      .values({ name, tag, slug })
      .returning();
    const [member] = await tx
      .insert(clubMembers)
      .values({ gameId, clubId: club.id, role: "captain", playerId: p.id })
      .onConflictDoNothing()
      .returning();
    if (!member) back("/equipo", "error", "Ya tienes un club en este juego.");
  });
  back("/equipo", "ok", "Club creado.");
}
export async function invite(f: FormData) {
  const p = await player(),
    gameId = Number(f.get("game")),
    clubId = Number(f.get("club"));
  if (!(await captainForGame(p.id, clubId, gameId)))
    back("/equipo", "error", "Hace falta ser capitán de este equipo.");
  await getDb()
    .insert(invites)
    .values({
      gameId,
      clubId,
      token: randomBytes(16).toString("hex"),
      expiresAt: new Date(Date.now() + 7 * 86400000),
    });
  back(
    "/equipo",
    "ok",
    "Invitación creada. Comparte el código con tus jugadores.",
  );
}
export async function join(f: FormData) {
  const p = await player();
  await getDb().transaction(async (tx) => {
    const [i] = await tx
      .select()
      .from(invites)
      .where(
        and(
          eq(invites.token, String(f.get("token")).trim()),
          gt(invites.expiresAt, new Date()),
        ),
      );
    if (!i) back("/equipo", "error", "Código caducado o incorrecto.");
    const [m] = await tx
      .insert(clubMembers)
      .values({ clubId: i.clubId, gameId: i.gameId, playerId: p.id })
      .onConflictDoNothing()
      .returning();
    if (!m) back("/equipo", "error", "Ya perteneces a un club de este juego.");
  });
  back("/equipo", "ok", "Ya formas parte del equipo.");
}
export async function attendance(f: FormData) {
  const p = await player(),
    id = Number(f.get("registration"));
  const [row] = await getDb()
    .select({ r: registrations, t: tournaments })
    .from(registrations)
    .innerJoin(tournaments, eq(tournaments.id, registrations.tournamentId))
    .where(eq(registrations.id, id));
  if (!row || !(await captainForGame(p.id, row.r.clubId, row.t.gameId)))
    back("/equipo", "error", "Se requiere la capitanía de este equipo.");
  if (f.get("step") === "withdraw") {
    await getDb().transaction(async (tx) => {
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
      await checkIn(getDb(), { registrationId: id });
    } catch (e) {
      if (e instanceof DomainError) back("/equipo", "error", e.message);
      throw e;
    }
  }
  back("/equipo", "ok", "Inscripción actualizada.");
}
