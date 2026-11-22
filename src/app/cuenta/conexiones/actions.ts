"use server";
import { cookies, headers } from "next/headers";
import { randomBytes } from "node:crypto";
import { redirect } from "next/navigation";
import { eq, and } from "drizzle-orm";
import { getDb } from "@/db";
import { gameLinks, socialClaims } from "@/db/schema";
import { requireUser, back } from "@/lib/guard";
import {
  isProvider,
  ready,
  callbackOrigin,
  authorization,
  fetchPersonalStats,
} from "@/lib/game-accounts";
const path = "/cuenta/conexiones";
export async function claimSocial(f: FormData) {
  const u = await requireUser(path);
  const handle = String(f.get("handle") ?? "").trim().replace(/^@/,"").toLowerCase();
  if (!u.player || !/^[a-z0-9_]{1,15}$/.test(handle) || !f.has("consent"))
    back(path,"error","Introduce un usuario de X válido y acepta la vinculación.");
  const row = {playerId:u.player.id,handle,challenge:"FASE1-"+randomBytes(8).toString("hex")};
  await getDb().insert(socialClaims).values(row).onConflictDoUpdate({target:socialClaims.playerId,set:{handle,challenge:row.challenge}});
  back(path,"ok","Añade el código a tu biografía de X para que organización compruebe el control de la cuenta.");
}
export async function changeVisibility(f: FormData) {
  const u = await requireUser(path);
  const provider = String(f.get("provider"));
  if (!u.player || u.player.isMinor || !(isProvider(provider) || provider==="twitter")) back(path,"error","Perfil no disponible.");
  await getDb().update(gameLinks).set({publicLabel:f.get("visible")==="yes"}).where(and(eq(gameLinks.playerId,u.player.id),eq(gameLinks.provider,provider)));
  back(path,"ok","Visibilidad actualizada.");
}
export async function removeSocial() {
  const u = await requireUser(path);
  if (!u.player) back(path,"error","Necesitas una ficha de jugador.");
  const id=u.player.id;
  await getDb().transaction(async tx=>{
    await tx.delete(socialClaims).where(eq(socialClaims.playerId,id));
    await tx.delete(gameLinks).where(and(eq(gameLinks.playerId,id),eq(gameLinks.provider,"twitter")));
  });
  back(path,"ok","Vinculación de X retirada.");
}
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
  if (link.subject.startsWith("demo:")) back(path,"error","Esta identidad de ejemplo no consulta estadísticas externas.");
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
