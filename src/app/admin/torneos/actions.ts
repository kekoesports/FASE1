"use server";
import { and, eq, ne } from "drizzle-orm";
import { tournaments, registrations, auditLog } from "@/db/schema";
import { getDb } from "@/db";
import { back, requirePermission } from "@/lib/guard";
import { createOpen } from "@/lib/pilot";
import {
  DomainError,
  freezeRosters,
  generateBracket,
  startMatch,
} from "@/lib/competition";


export async function newTournament(f: FormData) {
  const u = await requirePermission("rules.publish");
  const path = "/admin/torneos?juego="+Number(f.get("gameId"));
  const value = (key: string) => String(f.get(key) ?? "").trim();
  const utc = (key: string) => new Date(value(key) + "Z");
  try {
    await createOpen(getDb(), u.id, {
      name: value("name"),confirmFive:f.has("confirmFive"),
      seasonName: value("seasonName"),
      seasonId: Number(f.get("seasonId")),
      gameId: Number(f.get("gameId")),
      slots: Number(f.get("slots")),
      format: "champions",
      bestOf: Number(f.get("bestOf")),
      startsAt: utc("start"),
      registrationClosesAt: utc("close"),
      checkinClosesAt: utc("checkin"),
      timezone: value("zone"),
      regulation: value("rules"),
      prizes: ["gold","silver","bronze"].map(place=>value(place)),
    });
  } catch (e) {
    if (e instanceof DomainError) back(path, "error", e.message);
    throw e;
  }
  back(path, "ok", "Torneo creado. La inscripción está abierta.");
}
export async function phase(f: FormData) {
  const path = "/admin/torneos?juego="+Number(f.get("gameId"));
  const actor = await requirePermission("tournaments.edit");
  const id = Number(f.get("id"));
  try {
    if (f.get("step") === "freeze") await freezeRosters(getDb(), id);
    else if (f.get("step") === "bracket") await generateBracket(getDb(), id);
    else if(f.get("step")==="early" && f.get("confirm")==="on")
      await generateBracket(getDb(),id,{early:{actorId:actor.id,reason:String(f.get("reason")??"")}});
    else throw new DomainError("INPUT", "Confirma la acción solicitada.");
  } catch (e) {
    if (e instanceof DomainError) back(path, "error", e.message);
    throw e;
  }
  back(path, "ok", "Fase actualizada.");
}
export async function start(f: FormData) {
  await requirePermission("matches.result");
  const r = await startMatch(getDb(), Number(f.get("id")));
  back(
    "/admin/partidos",
    r.started ? "ok" : "error",
    r.started
      ? "Partido en juego."
      : r.reason==="lineups"?"Falta confirmar los cinco titulares en ambas capitanías.":r.reason==="veto"?"Falta completar el veto de mapas de CS2.":"Revisa el estado o la retención de emisión.",
  );
}

export async function editSchedule(f: FormData) {
  const path = "/admin/torneos?juego="+Number(f.get("gameId"));
  const u = await requirePermission("tournaments.edit");
  const id = Number(f.get("id")),
    slots = Number(f.get("slots"));
  const date = (k: string) => new Date(String(f.get(k)) + "Z");
  const startsAt = date("start"),
    registrationClosesAt = date("close"),
    checkinClosesAt = date("checkin");
  if (
    !(
      new Date() < registrationClosesAt &&
      registrationClosesAt < checkinClosesAt &&
      checkinClosesAt <= startsAt
    ) ||
    !Number.isInteger(slots) ||
    slots < 2 ||
    slots > 128
  )
    back(path, "error", "Revisa las fechas y las plazas del torneo.");
  await getDb().transaction(async (tx) => {
    const [t] = await tx
      .select()
      .from(tournaments)
      .where(eq(tournaments.id, id))
      .for("update");
    if(t && t.format!=="single" && (t.format==="champions"?![16,40].includes(slots):slots!==4)) back(path,"error","Revisa el aforo fijo del formato elegido.");
    const active = await tx
      .select({ id: registrations.id })
      .from(registrations)
      .where(
        and(
          eq(registrations.tournamentId, id),
          ne(registrations.status, "withdrawn"),
        ),
      )
      .limit(1);
    if (t?.status !== "registration" || active.length)
      back(
        path,
        "error",
        "Los plazos solo se editan antes de la primera inscripción.",
      );
    await tx
      .update(tournaments)
      .set({ startsAt, registrationClosesAt, checkinClosesAt, slots })
      .where(eq(tournaments.id, id));
    await tx
      .insert(auditLog)
      .values({
        actorId: u.id,
        action: "schedule_updated",
        entity: "tournament",
        entityId: id,
      });
  });
  back(path, "ok", "Fechas y plazas actualizadas.");
}
