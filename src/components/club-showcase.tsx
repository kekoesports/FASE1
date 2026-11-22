import { eq, and, sql, isNull } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { clubs, clubApplications, clubMembers } from "@/db/schema";
import { back, requireUser } from "@/lib/guard";
import { Flash } from "./flash";
const external = z.url().refine((s) => s.startsWith("https://"));
async function apply(f: FormData) {
  "use server";
  const slug = String(f.get("slug")),
    path = "/clubes/" + encodeURIComponent(slug);
  const data = z
    .object({
      name: z.string().trim().min(2).max(60),
      email: z.email().max(180),
      message: z.string().trim().min(12).max(1500),
    })
    .safeParse(Object.fromEntries(f));
  if (!data.success || f.get("empresa"))
    back(path, "error", "Revisa el alias, el correo y la presentación.");
  const db = getDb();
  const ok = await db.transaction(async (tx) => {
    const [c] = await tx
      .select()
      .from(clubs)
      .where(and(eq(clubs.slug, slug), eq(clubs.admission, "approved")))
      .for("update");
    if (!c) return false;
    const [n] = await tx
      .select({ n: sql<number>`count(*)::int` })
      .from(clubApplications)
      .where(
        and(
          eq(clubApplications.clubId, c.id),
          sql`created>now()-interval '1 hour'`,
        ),
      );
    if (n.n >= 30) return false;
    await tx
      .insert(clubApplications)
      .values({
        ...data.data,
        email: data.data.email.toLowerCase(),
        clubId: c.id,
      })
      .onConflictDoNothing();
    return true;
  });
  back(
    path,
    ok ? "ok" : "error",
    ok
      ? "Solicitud registrada. El club puede leerla en su bandeja."
      : "Recepción temporalmente no disponible.",
  );
}
export function ApplyClub({
  slug,
  notice,
}: {
  slug: string;
  notice: { ok?: string; error?: string };
}) {
  return (
    <section id="cantera" className="feature-copy">
      <h2>Solicita entrar en el club</h2>
      <Flash {...notice} />
      <form className="op-form" action={apply}>
        <input type="hidden" name="slug" value={slug} />
        <input type="hidden" name="empresa" />
        <label>
          Tu alias
          <input name="name" required maxLength={60} />
        </label>
        <label>
          Correo de respuesta
          <input type="email" name="email" required />
        </label>
        <label>
          Juego, rol y trayectoria
          <textarea name="message" required minLength={12} maxLength={1500} />
        </label>
        <p>
          La capitanía recibirá tu presentación y podrá responderte por correo.
        </p>
        <button className="cta">Enviar al club</button>
      </form>
    </section>
  );
}
async function save(f: FormData) {
  "use server";
  const u = await requireUser(),
    id = Number(f.get("club"));
  if (!u.player) back("/equipo", "error", "Necesitas ser capitán.");
  const db = getDb(),
    [m] = await db
      .select()
      .from(clubMembers)
      .where(
        and(
          eq(clubMembers.playerId, u.player.id),
          eq(clubMembers.clubId, id),
          eq(clubMembers.role, "captain"),
          isNull(clubMembers.leftAt),
        ),
      );
  if (!m) back("/equipo", "error", "Solo la capitanía edita la ficha.");
  const history = String(f.get("history")).trim(),
    social = String(f.get("social")).trim(),
    video = String(f.get("video")).trim(),
    sponsors = String(f.get("sponsors"))
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
  if (
    history.length > 1800 ||
    sponsors.length > 12 ||
    sponsors.some((s) => s.length > 90) ||
    [social, video].some(
      (s) => s && !external.safeParse(s).success && s !== "/emision-demo",
    )
  )
    back("/equipo", "error", "Revisa los enlaces HTTPS y los textos.");
  await db
    .update(clubs)
    .set({ showcase: { history, social, video, sponsors } })
    .where(eq(clubs.id, id));
  back("/equipo", "ok", "Ficha pública actualizada.");
}
export async function ClubEditor({
  club,
}: {
  club: typeof clubs.$inferSelect;
}) {
  const items = await getDb()
      .select()
      .from(clubApplications)
      .where(eq(clubApplications.clubId, club.id))
      .orderBy(sql`created desc`)
      .limit(50),
    p = club.showcase;
  return (
    <details>
      <summary>Presentación pública y solicitudes ({items.length})</summary>
      <form className="op-form" action={save}>
        <input type="hidden" name="club" value={club.id} />
        <label>
          Trayectoria
          <textarea name="history" defaultValue={p?.history} />
        </label>
        <label>
          Patrocinadores, separados por comas
          <input name="sponsors" defaultValue={p?.sponsors.join(", ")} />
        </label>
        <label>
          Red social
          <input name="social" defaultValue={p?.social} />
        </label>
        <label>
          Vídeo del club
          <input name="video" defaultValue={p?.video} />
        </label>
        <button className="cta">Guardar ficha</button>
      </form>
      {items.map((i) => (
        <article key={i.id}>
          <strong>{i.name}</strong>
          <p>{i.message}</p>
          <a className="link" href={"mailto:" + i.email}>
            {i.email}
          </a>{" "}
          · {i.state === "sent" ? "Correo enviado" : "En bandeja"}
        </article>
      ))}
    </details>
  );
}
