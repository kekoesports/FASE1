"use server";
import { activateRepresentative } from "@/lib/club-access";
import { and, eq, inArray, isNull } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import {
  clubs,
  clubApplicants,
  clubMembers,
  creatorProfiles,
  tournaments,
  auditLog,
} from "@/db/schema";
import { back, requireUser, requirePermission } from "@/lib/guard";
import { createOpen } from "@/lib/pilot";
import { DomainError, freezeRosters, generateBracket } from "@/lib/competition";

export async function applyClub(f: FormData) {
  const u = await requireUser("/equipo");
  const id = Number(f.get("club")),
    note = String(f.get("proposal") ?? "").trim();
  if (!Number.isSafeInteger(id) || note.length < 15 || note.length > 1200)
    back(
      "/equipo",
      "error",
      "Describe tu equipo en entre 15 y 1.200 caracteres.",
    );
  const playerId = u.player?.id;
  await getDb().transaction(async (tx) => {
    const [captain] = playerId
      ? await tx
          .select()
          .from(clubMembers)
          .where(
            and(
              eq(clubMembers.clubId, id),
              eq(clubMembers.playerId, playerId),
              eq(clubMembers.role, "captain"),
              isNull(clubMembers.leftAt),
            ),
          )
          .for("share")
      : [];
    const [applicant] = captain
      ? []
      : await tx
          .select()
          .from(clubApplicants)
          .where(
            and(eq(clubApplicants.userId, u.id), eq(clubApplicants.clubId, id)),
          );
    if (!captain && !applicant)
      back(
        "/equipo",
        "error",
        "Solo puede solicitar acceso un capitán del club.",
      );
    const changed = await tx
      .update(clubs)
      .set({ admission: "pending", application: note })
      .where(
        and(eq(clubs.id, id), inArray(clubs.admission, ["new", "rejected"])),
      )
      .returning({ id: clubs.id });
    if (!changed.length)
      back("/equipo", "error", "Esta solicitud ya está en trámite o aprobada.");
  });
  back("/equipo", "ok", "Solicitud de club enviada.");
}

export async function applyCreator(f: FormData) {
  const u = await requireUser("/creadores");
  if (!u.player)
    back(
      "/creadores",
      "error",
      "Tu club debe estar admitido para presentar un canal.",
    );
  const input = z
    .object({
      channel: z.url({ protocol: /^https$/ }).max(400),
      followers: z.coerce.number().int().min(0).max(2147483647),
      proposal: z.string().trim().min(15).max(1200),
    })
    .safeParse(Object.fromEntries(f));
  if (!input.success || !String(f.get("followers") ?? "").trim())
    back(
      "/creadores",
      "error",
      "Revisa el enlace HTTPS, la audiencia y la propuesta (mínimo 15 caracteres).",
    );
  const values = { userId: u.id, ...input.data, status: "pending" };
  const saved = await getDb()
    .insert(creatorProfiles)
    .values(values)
    .onConflictDoUpdate({
      target: creatorProfiles.userId,
      set: values,
      setWhere: eq(creatorProfiles.status, "rejected"),
    })
    .returning({ id: creatorProfiles.userId });
  if (!saved.length)
    back("/creadores", "error", "Tu solicitud ya está en revisión o aprobada.");
  back("/creadores", "ok", "Canal enviado a revisión.");
}

export async function review(f: FormData) {
  const u = await requirePermission("users.manage");
  const id = Number(f.get("id")),
    kind = f.get("kind"),
    decision = f.get("decision");
  if (
    !Number.isSafeInteger(id) ||
    !["club", "creator"].includes(String(kind)) ||
    !["approved", "rejected"].includes(String(decision))
  )
    back("/admin/solicitudes", "error", "Decisión no válida.");
  if (kind === "creator" && decision === "approved" && !f.has("ownership"))
    back(
      "/admin/solicitudes",
      "error",
      "Verifica el código de titularidad en el canal antes de aprobar.",
    );
  const status = String(decision);
  await getDb().transaction(async (tx) => {
    const rows =
      kind === "club"
        ? await tx
            .update(clubs)
            .set({
              admission: status,
              partner: status === "approved" && f.has("partner"),
            })
            .where(and(eq(clubs.id, id), eq(clubs.admission, "pending")))
            .returning({ id: clubs.id })
        : await tx
            .update(creatorProfiles)
            .set({ status })
            .where(
              and(
                eq(creatorProfiles.userId, id),
                eq(creatorProfiles.status, "pending"),
              ),
            )
            .returning({ id: creatorProfiles.userId });
    if (!rows.length)
      back("/admin/solicitudes", "error", "La solicitud ya fue resuelta.");
    if (kind === "club" && status === "approved")
      await activateRepresentative(tx, id);
    await tx.insert(auditLog).values({
      actorId: u.id,
      entity: String(kind),
      entityId: id,
      action: "application_" + status,
    });
  });
  back("/admin/solicitudes", "ok", "Decisión guardada.");
}
export async function partnerStatus(f: FormData) {
  const u = await requirePermission("users.manage");
  const id = Number(f.get("id"));
  await getDb().transaction(async (tx) => {
    const [club] = await tx
      .update(clubs)
      .set({ partner: f.has("partner") })
      .where(and(eq(clubs.id, id), eq(clubs.admission, "approved")))
      .returning({ id: clubs.id });
    if (!club)
      back("/admin/solicitudes", "error", "Selecciona un club admitido.");
    await tx.insert(auditLog).values({
      actorId: u.id,
      entity: "club",
      entityId: id,
      action: "partner_updated",
    });
  });
  back("/admin/solicitudes", "ok", "Distintivo actualizado.");
}
export async function creatorTournament(f: FormData) {
  const u = await requireUser("/creadores");
  const value = (k: string) => String(f.get(k) ?? "").trim();
  const date = (k: string) => new Date(value(k) + "Z");
  try {
    await createOpen(getDb(), u.id, {
      confirmFive:true,
      community: true,
      name: value("name"),
      gameId: Number(f.get("gameId")),
      seasonName: value("name"),
      slots: Number(f.get("slots")),
      format: "champions",
      bestOf: Number(f.get("bestOf")),
      timezone: "Europe/Madrid",
      startsAt: date("start"),
      registrationClosesAt: date("close"),
      checkinClosesAt: date("checkin"),
      regulation: value("rules"),
      prizes: ["gold","silver","bronze"].map(place=>value(place)),
    });
  } catch (e) {
    if (e instanceof DomainError) back("/creadores", "error", e.message);
    throw e;
  }
  back("/creadores", "ok", "Torneo de comunidad publicado.");
}
export async function creatorPhase(f: FormData) {
  const u = await requireUser("/creadores"),
    id = Number(f.get("id"));
  const [own] = await getDb()
    .select({ id: tournaments.id })
    .from(tournaments)
    .innerJoin(
      creatorProfiles,
      eq(creatorProfiles.userId, tournaments.creatorId),
    )
    .where(
      and(
        eq(tournaments.id, id),
        eq(tournaments.creatorId, u.id),
        eq(creatorProfiles.status, "approved"),
      ),
    );
  if (!own)
    back(
      "/creadores",
      "error",
      "Solo puedes organizar tus torneos verificados.",
    );
  try {
    if (f.get("phase") === "freeze") await freezeRosters(getDb(), id);
    else if (f.get("phase") === "bracket") await generateBracket(getDb(), id);
    else back("/creadores", "error", "Fase desconocida.");
  } catch (e) {
    if (e instanceof DomainError) back("/creadores", "error", e.message);
    throw e;
  }
  back("/creadores", "ok", "Fase actualizada.");
}
