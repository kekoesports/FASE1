"use server";
import { and, eq, ne, sql } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import {
  communityBriefs as briefs,
  creatorProfiles,
  fanEntries,
  games,
} from "@/db/schema";
import { currentUser } from "@/lib/auth";
import { back, requireUser, requirePermission } from "@/lib/guard";
const hub = "/creadores",
  desk = "/admin/comunidades";
export async function propose(f: FormData) {
  const u = await currentUser(),
    db = getDb();
  const [verified] = u
    ? await db
        .select()
        .from(creatorProfiles)
        .where(
          and(
            eq(creatorProfiles.userId, u.id),
            eq(creatorProfiles.status, "approved"),
          ),
        )
    : [];
  const data = z
    .object({
      email: z.email().max(180),
      channel: z
        .url()
        .refine(
          (s) =>
            (verified?.channel === s && s.startsWith("https://")) ||
            /^https:\/\/(?:www\.)?(?:twitch\.tv|youtube\.com)\//i.test(s),
        )
        .pipe(z.string().max(300)),
      title: z.string().trim().min(4).max(90),
      mode: z.enum(["duelo", "asesoria"]),
      game: z.coerce.number().int().positive(),
      capacity: z.coerce.number().int().min(2).max(64),
      start: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    })
    .safeParse({
      ...Object.fromEntries(f),
      email: (u?.email ?? String(f.get("email"))).trim().toLowerCase(),
    });
  if (!data.success || f.get("empresa"))
    back(hub, "error", "Revisa el canal, el nombre, la fecha y las plazas.");
  const d = data.data,
    startsAt = new Date(d.start + "T12:00:00Z");
  if (
    !Number.isFinite(+startsAt) ||
    startsAt.toISOString().slice(0, 10) !== d.start ||
    +startsAt <= Date.now()
  )
    back(hub, "error", "Elige una fecha futura.");
  const id = await db.transaction(async (tx) => {
    await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${d.email}))`);
    const [g] = await tx
      .select()
      .from(games)
      .where(and(eq(games.id, d.game), eq(games.visible, true)));
    if (!g) return 0;
    const [prior] = await tx
      .select()
      .from(briefs)
      .where(
        and(
          eq(briefs.email, d.email),
          eq(briefs.title, d.title),
          eq(briefs.startsAt, startsAt),
        ),
      );
    if (prior)
      return prior.ownerId === u?.id && prior.state === "open" ? prior.id : -1;
    const [{ n }] = await tx
      .select({ n: sql<number>`count(*)::int` })
      .from(briefs)
      .where(
        and(
          eq(briefs.email, d.email),
          ne(briefs.state, "closed"),
          ne(briefs.state, "dismissed"),
          sql`starts_at>now()`,
        ),
      );
    if (n >= 5) return 0;
    const [p] = u
      ? await tx
          .select()
          .from(creatorProfiles)
          .where(
            and(
              eq(creatorProfiles.userId, u.id),
              eq(creatorProfiles.status, "approved"),
            ),
          )
      : [];
    const live = !!p && d.mode === "duelo";
    const [b] = await tx
      .insert(briefs)
      .values({
        ownerId: u?.id,
        email: d.email,
        channel: p?.channel ?? d.channel,
        title: d.title,
        gameId: d.game,
        mode: d.mode,
        capacity: d.capacity,
        startsAt,
        state: live ? "open" : "pending",
      })
      .returning();
    return live ? b.id : -1;
  });
  if (!id)
    back(
      hub,
      "error",
      "Juego no disponible o límite de cinco propuestas activas alcanzado.",
    );
  back(
    id > 0 ? hub + "/retos/" + id : hub,
    "ok",
    id > 0
      ? "Reto publicado. Comparte la dirección con tu comunidad."
      : "Propuesta recibida. Organización revisará el canal y el formato.",
  );
}
export async function joinChallenge(f: FormData) {
  const id = Number(f.get("id")),
    path = hub + "/retos/" + id;
  const data = z
    .object({
      alias: z.string().trim().min(2).max(50),
      email: z.email().max(180),
    })
    .safeParse(Object.fromEntries(f));
  if (!data.success || f.get("empresa"))
    back(path, "error", "Revisa tu alias y correo.");
  const result = await getDb().transaction(async (tx) => {
    const [b] = await tx
      .select()
      .from(briefs)
      .where(eq(briefs.id, id))
      .for("update");
    if (!b || b.state !== "open" || +b.startsAt <= Date.now()) return "closed";
    const [{ n }] = await tx
      .select({ n: sql<number>`count(*)::int` })
      .from(fanEntries)
      .where(and(eq(fanEntries.briefId, id), eq(fanEntries.state, "active")));
    if (n >= b.capacity + 100) return "closed";
    const [row] = await tx
      .insert(fanEntries)
      .values({
        ...data.data,
        email: data.data.email.trim().toLowerCase(),
        briefId: id,
      })
      .onConflictDoNothing()
      .returning();
    return row ? (n < b.capacity ? "in" : "wait") : "duplicate";
  });
  back(
    path,
    result === "closed" ? "error" : "ok",
    result === "closed"
      ? "La convocatoria se ha cerrado."
      : result === "wait"
        ? "Estás en la lista de espera. Conservamos el orden de llegada."
        : result === "in"
          ? "Plaza reservada. Consulta tu turno en la lista."
          : "Petición procesada. Cada correo participa una vez.",
  );
}
export async function reviewBrief(f: FormData) {
  await requirePermission("users.manage");
  const id = Number(f.get("id")),
    op = String(f.get("op"));
  if (!["review", "closed"].includes(op))
    back(desk, "error", "Acción no válida.");
  await getDb()
    .update(briefs)
    .set({ state: op === "closed" ? "dismissed" : op })
    .where(and(eq(briefs.id, id), sql`state in ('pending','review')`));
  back(desk, "ok", "Propuesta actualizada.");
}
export async function activate(f: FormData) {
  const u = await requireUser(),
    id = Number(f.get("id")),
    db = getDb();
  const [p] = await db
    .select()
    .from(creatorProfiles)
    .where(
      and(
        eq(creatorProfiles.userId, u.id),
        eq(creatorProfiles.status, "approved"),
      ),
    );
  if (!p) back(hub, "error", "Verifica primero tu canal.");
  const [b] = await db
    .update(briefs)
    .set({ ownerId: u.id, channel: p.channel, state: "open" })
    .where(
      and(
        eq(briefs.id, id),
        eq(briefs.email, u.email.toLowerCase()),
        eq(briefs.mode, "duelo"),
        sql`state in ('pending','review') and starts_at>now()`,
      ),
    )
    .returning();
  if (!b) back(hub, "error", "La solicitud ya no está disponible.");
  back(hub + "/retos/" + id, "ok", "Reto publicado.");
}
export async function manageChallenge(f: FormData) {
  const u = await requireUser(),
    id = Number(f.get("id")),
    path = hub + "/retos/" + id;
  await getDb().transaction(async (tx) => {
    const [b] = await tx
      .select()
      .from(briefs)
      .where(eq(briefs.id, id))
      .for("update");
    if (!b || b.state !== "open" || (b.ownerId !== u.id && u.role !== "admin"))
      back(hub, "error", "Solo el organizador gestiona los turnos.");
    if (f.has("remove"))
      await tx
        .update(fanEntries)
        .set({ state: "withdrawn" })
        .where(
          and(
            eq(fanEntries.id, Number(f.get("remove"))),
            eq(fanEntries.briefId, id),
          ),
        );
    else if (f.has("end"))
      await tx.update(briefs).set({ state: "closed" }).where(eq(briefs.id, id));
  });
  back(path, "ok", "Convocatoria actualizada.");
}
