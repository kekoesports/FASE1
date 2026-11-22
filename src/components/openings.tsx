import Link from "next/link";
import { and, eq, isNull } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { vacancies, clubs, clubMembers, games } from "@/db/schema";
import { back, requireUser } from "@/lib/guard";
import { openings, vacancyKinds } from "@/lib/opportunities";
import { ClubBadge } from "./ui";
async function manage(f: FormData) {
  "use server";
  const u = await requireUser(),
    club = Number(f.get("club")),
    db = getDb();
  if (!u.player) back("/equipo", "error", "Se necesita capitanía.");
  const result = await db.transaction(async (tx) => {
    const [cap] = await tx
      .select()
      .from(clubMembers)
      .innerJoin(clubs, eq(clubs.id, clubMembers.clubId))
      .where(
        and(
          eq(clubs.id, club),
          eq(clubs.admission, "approved"),
          eq(clubMembers.playerId, u.player!.id),
          eq(clubMembers.role, "captain"),
          isNull(clubMembers.leftAt),
        ),
      )
      .for("update");
    if (!cap) return false;
    if (f.has("close")) {
      await tx
        .update(vacancies)
        .set({ active: false })
        .where(
          and(
            eq(vacancies.clubId, club),
            eq(vacancies.id, Number(f.get("close"))),
          ),
        );
      return true;
    }
    const data = z
      .object({
        title: z.string().trim().min(3).max(75),
        detail: z.string().trim().min(12).max(600),
        kind: z.enum(["jugador", "creador"]),
        game: z.coerce.number().int().positive(),
      })
      .safeParse(Object.fromEntries(f));
    if (!data.success) return false;
    const [g] = await tx
      .select()
      .from(games)
      .where(and(eq(games.id, data.data.game), eq(games.visible, true)));
    if (!g) return false;
    const list = await tx
      .select({ id: vacancies.id })
      .from(vacancies)
      .where(and(eq(vacancies.clubId, club), eq(vacancies.active, true)));
    if (list.length >= 12) return false;
    const { title, detail, kind } = data.data;
    await tx
      .insert(vacancies)
      .values({ clubId: club, gameId: g.id, title, detail, kind });
    return true;
  });
  back(
    "/equipo",
    result ? "ok" : "error",
    result
      ? "Convocatorias actualizadas."
      : "Revisa la capitanía, los campos y el límite de doce vacantes abiertas.",
  );
}
export async function OpeningEditor({ club }: { club: number }) {
  const [rows, gs] = await Promise.all([
    openings({ club }),
    getDb().select().from(games).where(eq(games.visible, true)),
  ]);
  return (
    <details className="feature-copy">
      <summary>Publicar vacantes de jugadores y creadores</summary>
      <form className="op-form" action={manage}>
        <input type="hidden" name="club" value={club} />
        <label>
          Puesto que buscas
          <input name="title" required maxLength={75} />
        </label>
        <label>
          Perfil
          <select name="kind">
            {Object.entries(vacancyKinds).map(([k, v]) => (
              <option value={k} key={k}>
                {v}
              </option>
            ))}
          </select>
        </label>
        <label>
          Juego de la convocatoria
          <select name="game">
            {gs.map((g) => (
              <option key={g.id} value={g.id}>
                {g.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          Requisitos y disponibilidad
          <textarea name="detail" minLength={12} maxLength={600} required />
        </label>
        <button className="cta">Publicar convocatoria</button>
      </form>
      {rows.map(({ v }) => (
        <form action={manage} key={v.id}>
          <input type="hidden" name="club" value={club} />
          {v.title} ·{" "}
          <button className="link" name="close" value={v.id}>
            Cerrar vacante
          </button>
        </form>
      ))}
    </details>
  );
}
export async function Openings({
  game,
  club,
}: {
  game?: string;
  club?: number;
}) {
  const rows = await openings({ game, club });
  return (
    <section className="recruit-board" id="convocatorias">
      <h2>{club ? "Puestos abiertos en el club" : "Convocatorias de clubes"}</h2>
      {rows.length ? (
        <div className="vacancy-list">
          {rows.map(({ v, c, g }) => (
            <article className="feature-copy" key={v.id}>
              <small>
                {g.short} · {vacancyKinds[v.kind as keyof typeof vacancyKinds]}
              </small>
              {!club && <Link href={"/clubes/"+c.slug+"#convocatorias"} className="club-byline">
                <ClubBadge tag={c.tag} slug={c.slug} />
                {c.name}
              </Link>}
              <h3>{v.title}</h3>
              <p>{v.detail}</p>
              <Link
                className="link"
                href={"/clubes/" + c.slug + "?vacante=" + v.id + "#cantera"}
              >
                {club ? "Presentar candidatura" : "Ver puesto y aplicar"} ↗
              </Link>
            </article>
          ))}
        </div>
      ) : (
        <p>Sin convocatorias abiertas{game ? " en este juego" : ""}.</p>
      )}
    </section>
  );
}
