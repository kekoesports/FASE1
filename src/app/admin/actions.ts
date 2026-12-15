"use server";
import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { news, sponsors, games, rules, users, auditLog, tournaments } from "@/db/schema";
import { requirePermission, back } from "@/lib/guard";
import { can } from "@/lib/permissions";
import { newsTournament } from "@/lib/queries";
import { isPartnerDesign } from "@/lib/partner-designs";
import {
  DomainError, correctResult, resolveDispute, setHold, publishStandings, awardSeasonChampion,
} from "@/lib/competition";

const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const slugify = (s: string) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 100);

async function guarded(path: string, fn: () => Promise<unknown>, ok: string) {
  try { await fn(); } catch (e) {
    if (e instanceof DomainError) back(path, "error", e.message);
    throw e;
  }
  back(path, "ok", ok);
}

// ── Noticias ──
export async function saveNews(form: FormData) {
  const u = await requirePermission("news.edit");
  const id = Number(form.get("id") || 0);
  const status = str(form, "status") as "draft" | "scheduled" | "published";
  if (status !== "draft" && !can(u.role, "news.publish")) back("/admin/noticias", "error", "No puedes publicar noticias.");
  const title = str(form, "title");
  const coverAlt = str(form, "coverAlt");
  if (!title) back(id ? `/admin/noticias/${id}` : "/admin/noticias/nueva", "error", "El título es obligatorio.");
  if (status !== "draft" && !coverAlt) back(id ? `/admin/noticias/${id}` : "/admin/noticias/nueva", "error", "Para publicar, la portada necesita texto alternativo.");
  const publishAtRaw = str(form, "publishAt");
  const publishAt = status === "published" ? (publishAtRaw ? new Date(publishAtRaw) : new Date()) : status === "scheduled" ? new Date(publishAtRaw) : null;
  if (status === "scheduled" && (!publishAtRaw || isNaN(+publishAt!))) back(id ? `/admin/noticias/${id}` : "/admin/noticias/nueva", "error", "Indica fecha y hora de publicación.");
  let gameId = Number(form.get("gameId")) || null;
  const tournamentId = Number(form.get("tournamentId")) || null;
  if (tournamentId) {
    const edition = await newsTournament(tournamentId);
    if (!edition || (gameId && gameId !== edition.tournament.gameId))
      back(id ? `/admin/noticias/${id}` : "/admin/noticias/nueva", "error", "Elige un torneo publicado del mismo juego.");
    gameId = edition.tournament.gameId;
  }
  const values = {
    section:["clubes","convocatorias"].includes(str(form,"section"))?str(form,"section"):"competicion",title, excerpt: str(form, "excerpt"), body: str(form, "body"), coverAlt,
    tournamentId, gameId, featured: form.get("featured") === "on", status, publishAt, updatedAt: new Date(),
  };
  const db = getDb();
  let savedId = id;
  await db.transaction(async (tx) => {
    if (values.featured) await tx.update(news).set({ featured: false }).where(eq(news.featured, true));
    if (id) await tx.update(news).set(values).where(eq(news.id, id));
    else {
      const [n] = await tx.insert(news).values({ ...values, slug: `${slugify(title)}-${Date.now().toString(36)}`, authorId: u.id }).returning();
      savedId = n.id;
    }
    await tx.insert(auditLog).values({ actorId: u.id, action: id ? "news_updated" : "news_created", entity: "news", entityId: savedId, data: { status } });
  });
  back(`/admin/noticias/${savedId}`, "ok", status === "draft" ? "Borrador guardado." : status === "scheduled" ? "Noticia programada." : "Noticia publicada.");
}

// ── Patrocinadores ──
async function sponsorPlacement(f:FormData){
  const placement=str(f,"placement")||"home",category=str(f,"category")||"general";
  const [gameSlug,eventSlug,...extra]=placement.split("/");
  if(extra.length) back("/admin/patrocinadores","error","Ubicación no válida.");
  const available=placement==="home" || placement==="directorio" || (eventSlug?(await getDb().select({game:games.slug}).from(tournaments).innerJoin(games,eq(games.id,tournaments.gameId)).where(eq(tournaments.slug,eventSlug)))[0]?.game===gameSlug:(await getDb().select({id:games.id}).from(games).where(eq(games.slug,placement))).length>0);
  if(!available || !["general","regulated"].includes(category) || (category==="regulated" && (gameSlug!=="counter-strike-2" || !f.has("reviewed")))) back("/admin/patrocinadores","error","Las campañas de apuestas requieren revisión explícita y ubicación exclusiva en CS2.");
  return {placement,category};
}
function sponsorCreative(form: FormData) {
  const creative=str(form,"creative");
  return {headline:str(form,"headline").slice(0,100)||null,description:str(form,"description").slice(0,200)||null,creative:isPartnerDesign(creative)||["studio","video","servers","city"].includes(creative)?creative:"studio"};
}
export async function addSponsor(form: FormData) {
  const u = await requirePermission("sponsors.edit");
  const url = str(form, "url");
  if (!/^https?:\/\//.test(url)) back("/admin/patrocinadores", "error", "El enlace debe empezar por https://");
  await getDb().insert(sponsors).values({ ...await sponsorPlacement(form), ...sponsorCreative(form),partnerClass:["tecnologia","institucional"].includes(str(form,"partnerClass"))?str(form,"partnerClass"):"general", name: str(form, "name"), url, tier: str(form, "tier") === "principal" ? "principal" : "colaborador", sort: Number(form.get("sort") || 99) });
  await getDb().insert(auditLog).values({ actorId: u.id, action: "sponsor_added", entity: "sponsor" });
  back("/admin/patrocinadores", "ok", "Patrocinador añadido.");
}
export async function updateSponsor(form: FormData) {
  await requirePermission("sponsors.edit");
  const id = Number(form.get("id"));
  await getDb().update(sponsors).set({ ...await sponsorPlacement(form), ...sponsorCreative(form), partnerClass:["tecnologia","institucional"].includes(str(form,"partnerClass"))?str(form,"partnerClass"):"general", sort: Number(form.get("sort")), active: form.get("active") === "on" }).where(eq(sponsors.id, id));
  back("/admin/patrocinadores", "ok", "Cambios guardados.");
}

// ── Juegos ──
export async function createGame(form: FormData) {
  const actor = await requirePermission("games.edit");
  const name = str(form,"name"), short = str(form,"short"), accent = str(form,"accent"), slug = slugify(name);
  const reserved = "admin alta api aviso-legal clubes comunidad contacto convivencia cookies creadores cuenta demo emision-demo entrar equipo estadisticas jugadores kekocoins matchmaking media-kit normativa-general noticias partidos partners privacidad recompensas recuperar salir sobre-nosotros soporte".split(" ");
  if (!name || name.length>80 || !slug || slug.length>40 || reserved.includes(slug) || !short || short.length>8 || !/^#[0-9a-f]{6}$/i.test(accent))
    back("/admin/juegos","error","Revisa el nombre, la abreviatura y el color del circuito.");
  const saved = await getDb().transaction(async tx => {
    const [game] = await tx.insert(games).values({name,short,slug,accent,visible:false,sort:100}).onConflictDoNothing({target:games.slug}).returning();
    if (game) await tx.insert(auditLog).values({actorId:actor.id,action:"game_created",entity:"game",entityId:game.id,data:{slug}});
    return !!game;
  });
  if (!saved) back("/admin/juegos","error","Ya existe un juego con esa ruta.");
  back("/admin/juegos","ok","Juego creado. Activa su visibilidad cuando esté listo.");
}
export async function toggleGame(form: FormData) {
  const u = await requirePermission("games.edit");
  const id = Number(form.get("id")); const visible = form.get("visible") === "1";
  await getDb().update(games).set({ visible }).where(eq(games.id, id));
  await getDb().insert(auditLog).values({ actorId: u.id, action: visible ? "game_shown" : "game_hidden", entity: "game", entityId: id });
  back("/admin/juegos", "ok", visible ? "Juego visible en la web." : "Juego oculto en la web.");
}

// ── Partidos ──
export async function setResult(form: FormData) {
  const u = await requirePermission("matches.result");
  await guarded("/admin/partidos", () => correctResult(getDb(), {
    matchId: Number(form.get("matchId")), scoreA: Number(form.get("scoreA")), scoreB: Number(form.get("scoreB")),
    actorId: u.id, reason: str(form, "reason") || "Acta firmada por el árbitro",
  }), "Resultado oficial guardado.");
}
export async function resolve(form: FormData) {
  const u = await requirePermission("disputes.resolve");
  const resolution = str(form, "resolution");
  if (resolution.length < 10) back("/admin/partidos", "error", "Motiva la resolución en al menos 10 caracteres.");
  await guarded("/admin/partidos", () => resolveDispute(getDb(), {
    disputeId: Number(form.get("disputeId")), scoreA: Number(form.get("scoreA")), scoreB: Number(form.get("scoreB")), actorId: u.id, resolution,
  }), "Reclamación resuelta. El resultado ya es oficial.");
}
export async function hold(form: FormData) {
  const u = await requirePermission("matches.result");
  await guarded("/admin/partidos", () => setHold(getDb(), Number(form.get("matchId")), form.get("held") === "1", u.id), form.get("held") === "1" ? "Partido retenido para emisión." : "Retención liberada.");
}

// ── Clasificación ──
export async function publish(form: FormData) {
  const u = await requirePermission("standings.publish");
  await guarded("/admin/clasificacion", () => publishStandings(getDb(), Number(form.get("seasonId")), u.id), "Nueva versión publicada.");
}
export async function seasonChampion(form: FormData) {
  const u = await requirePermission("trophies.manage");
  await guarded("/admin/clasificacion", () => awardSeasonChampion(getDb(), Number(form.get("seasonId")), u.id), "Trofeo de temporada concedido.");
}

// ── Normativa ──
export async function publishRules(form: FormData) {
  const u = await requirePermission("rules.publish");
  const id = Number(form.get("id"));
  await getDb().update(rules).set({ status: "published" }).where(eq(rules.id, id));
  await getDb().insert(auditLog).values({ actorId: u.id, action: "rules_published", entity: "rules", entityId: id });
  back("/admin/normativa", "ok", "Normativa publicada.");
}

// ── Usuarios ──
export async function setRole(form: FormData) {
  const u = await requirePermission("users.manage");
  const id = Number(form.get("id")); const role = str(form, "role") as "admin" | "staff" | "player";
  if (id === u.id) back("/admin/usuarios", "error", "No puedes cambiar tu propio rol.");
  await getDb().update(users).set({ role }).where(eq(users.id, id));
  await getDb().insert(auditLog).values({ actorId: u.id, action: "role_changed", entity: "user", entityId: id, data: { role } });
  back("/admin/usuarios", "ok", "Rol actualizado.");
}

export async function closeSeasonAction(f:FormData){
  const u=await requirePermission("trophies.manage");
  await guarded("/admin/clasificacion",()=>publishStandings(getDb(),Number(f.get("seasonId")),u.id,true),"Temporada cerrada y clasificación final publicada.");
}

export async function setBenchLimit(form:FormData){
  await requirePermission("games.edit");
  const value=String(form.get("bench")??"");
  if(!/^[0-3]$/.test(value))back("/admin/juegos","error","Elige entre cero y tres suplentes.");
  const [game]=await getDb().select({slug:games.slug}).from(games).where(eq(games.id,Number(form.get("id"))));
  if(game?.slug==="counter-strike-2" && value!=="2")back("/admin/juegos","error","CS2 admite cinco titulares, dos suplentes y un coach adicional.");
  await getDb().update(games).set({benchLimit:Number(value)}).where(eq(games.id,Number(form.get("id"))));
  back("/admin/juegos","ok","Convocatoria actualizada para nuevas ediciones.");
}
