import { redirect } from "next/navigation";
import { z } from "zod";
import { games, players, users } from "@/db/schema";
import { getDb } from "@/db";
import { eq } from "drizzle-orm";
import { Shell } from "@/components/shell";
import { Container } from "@/components/ui";
import { hashPassword } from "@/lib/password";
import { createSession } from "@/lib/auth";
import { back } from "@/lib/guard";
async function signup(f: FormData) {
  "use server";
  const v = z
    .object({
      email: z.email().max(200),
      nick: z.string().trim().min(2).max(40),
      pw: z.string().min(10).max(128),
      game: z.coerce.number().int().positive(),
    })
    .safeParse(Object.fromEntries(f));
  if (!v.success)
    back(
      "/alta",
      "error",
      "Revisa correo, nick y contraseña (mínimo diez caracteres).",
    );
  const d = v.data;
  const id = await getDb().transaction(async (tx) => {
    const [game] = await tx.select().from(games).where(eq(games.id, d.game));
    if (!game?.visible) back("/alta", "error", "Juego no disponible.");
    const [u] = await tx
      .insert(users)
      .values({
        email: d.email.toLowerCase(),
        passwordHash: hashPassword(d.pw),
      })
      .onConflictDoNothing()
      .returning();
    if (!u) back("/alta", "error", "El correo ya está registrado.");
    const [p] = await tx
      .insert(players)
      .values({
        nick: d.nick,
        mainGameId: d.game,
        userId: u.id,
        isMinor: f.get("minor") === "on",
      })
      .onConflictDoNothing()
      .returning();
    if (!p) back("/alta", "error", "Ese nick ya está en uso.");
    return u.id;
  });
  await createSession(id);
  redirect("/equipo");
}
export default async function Alta({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const gs = await getDb().select().from(games).where(eq(games.visible, true));
  return (
    <Shell>
      <Container className="py-12">
        <h1 className="display-title">Crear cuenta</h1>
        <form className="op-form" action={signup}>
          {(await searchParams).error && (
            <p role="alert">{(await searchParams).error}</p>
          )}
          <label>
            Nick
            <input name="nick" required minLength={2} maxLength={40} />
          </label>
          <label>
            Correo
            <input type="email" name="email" required />
          </label>
          <label>
            Contraseña
            <input
              name="pw"
              type="password"
              autoComplete="new-password"
              minLength={10}
              maxLength={128}
              required
            />
          </label>
          <label>
            Juego principal
            <select name="game">
              {gs.map((g) => (
                <option value={g.id} key={g.id}>
                  {g.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            <span>
              <input name="minor" type="checkbox" /> Soy menor de edad
            </span>
          </label>
          <button className="cta">Crear mi cuenta</button>
        </form>
      </Container>
    </Shell>
  );
}
