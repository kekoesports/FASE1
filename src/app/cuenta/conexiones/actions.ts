"use server";
import { cookies, headers } from "next/headers";
import { randomBytes } from "node:crypto";
import { redirect } from "next/navigation";
import { eq, and } from "drizzle-orm";
import { getDb } from "@/db";
import { gameLinks } from "@/db/schema";
import { requireUser, back } from "@/lib/guard";
import {
  isProvider,
  ready,
  callbackOrigin,
  authorization,
  fetchPersonalStats,
} from "@/lib/game-accounts";
const path = "/cuenta/conexiones";
async function identity(f: FormData) {
  const u = await requireUser(path),
    provider = String(f.get("provider"));
  if (!u.player || !isProvider(provider)) throw Error("Cuenta no disponible");
  return { provider, p: u.player };
}
export async function connect(f: FormData) {
  const { provider, p } = await identity(f);
  if (!ready(provider) || !f.has("consent"))
    back(path, "error", "Se necesita autorización para vincular la cuenta.");
  const origin = callbackOrigin((await headers()).get("host") ?? ""),
    state = randomBytes(32).toString("hex");
  (await cookies()).set("fase1_link_" + provider, p.id + "." + state, {
    path: "/cuenta/conexiones/" + provider + "/callback",
    httpOnly: true,
    secure: origin.startsWith("https:"),
    sameSite: "lax",
    maxAge: 600,
  });
  redirect(authorization(provider, origin, state));
}
export async function disconnect(f: FormData) {
  const { provider, p } = await identity(f);
  await getDb()
    .delete(gameLinks)
    .where(and(eq(gameLinks.playerId, p.id), eq(gameLinks.provider, provider)));
  back(path, "ok", "Cuenta desvinculada y estadísticas personales eliminadas.");
}
export async function sync(f: FormData) {
  const { provider, p } = await identity(f);
  const db = getDb();
  const [link] = await db
    .select()
    .from(gameLinks)
    .where(and(eq(gameLinks.playerId, p.id), eq(gameLinks.provider, provider)));
  if (!link) back(path, "error", "Primero vincula tu cuenta.");
  let totals;
  try {
    totals = await fetchPersonalStats(provider, link.subject);
  } catch {
    back(
      path,
      "error",
      "No se pudieron obtener estadísticas. Revisa la disponibilidad del proveedor, los permisos y la visibilidad del perfil.",
    );
  }
  await db
    .update(gameLinks)
    .set({ totals, syncedAt: new Date() })
    .where(eq(gameLinks.id, link.id));
  back(path, "ok", "Estadísticas personales actualizadas.");
}
