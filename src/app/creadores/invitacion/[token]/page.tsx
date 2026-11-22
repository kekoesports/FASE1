import { createHash } from "node:crypto";
import { eq, and, gt, sql } from "drizzle-orm";
import { redirect, notFound } from "next/navigation";
import { z } from "zod";
import { getDb } from "@/db";
import { creatorInvites, players, users } from "@/db/schema";
import { currentUser, createSession } from "@/lib/auth";
import { hashPassword } from "@/lib/password";
import { Shell } from "@/components/shell";
import { Container } from "@/components/ui";
const digest = (token: string) =>
  createHash("sha256").update(token).digest("hex");
export const metadata = {
  referrer: "no-referrer" as const,
  robots: { index: false, follow: false },
};
async function accept(f: FormData) {
  "use server";
  const token = String(f.get("token")),
    email = String(f.get("email")).toLowerCase().trim(),
    nick = String(f.get("nick")).trim(),
    pw = String(f.get("pw") || "");
  const u = await currentUser();
  if (!/^[0-9a-f]{64}$/.test(token)) notFound();
  const path = "/creadores/invitacion/" + token;
  if (
    !z.email().safeParse(email).success ||
    nick.length < 2 ||
    nick.length > 40 ||
    (!u && (pw.length < 10 || pw.length > 128)) ||
    (u && u.email !== email)
  )
    redirect(path + "?error=Revisa+los+datos+de+la+cuenta");
  const result = await getDb().transaction(async (tx) => {
    const [inv] = await tx
      .select()
      .from(creatorInvites)
      .where(
        and(
          eq(creatorInvites.digest, digest(token)),
          gt(creatorInvites.expiresAt, new Date()),
          eq(creatorInvites.email, email),
        ),
      )
      .for("update");
    if (!inv) return null;
    await tx.execute(
      sql`select pg_advisory_xact_lock(hashtext(${"creator-email:" + email}))`,
    );
    await tx.execute(
      sql`select pg_advisory_xact_lock(hashtext(${"creator-nick:" + nick}))`,
    );
    const [existing] = await tx
      .select()
      .from(users)
      .where(eq(users.email, email));
    if (existing && !u) return "login" as const;
    const [taken] = await tx
      .select()
      .from(players)
      .where(eq(players.nick, nick));
    if (taken && taken.userId !== u?.id) return null;
    const id =
      u?.id ??
      (
        await tx
          .insert(users)
          .values({ email, passwordHash: hashPassword(pw) })
          .returning()
      )[0].id;
    if (!u?.player) await tx.insert(players).values({ userId: id, nick });
    await tx
      .delete(creatorInvites)
      .where(eq(creatorInvites.digest, inv.digest));
    return id;
  });
  if (result === "login") redirect("/entrar?next=" + encodeURIComponent(path));
  if (!result) redirect(path + "?error=Comprueba+el+correo+y+el+alias");
  if (!u) await createSession(result);
  redirect("/creadores#canal");
}
export default async function Page({
  params,
  searchParams,
}: {
  params: Promise<{ token: string }>;
  searchParams: Promise<{ error?: string }>;
}) {
  const { token } = await params;
  if (!/^[0-9a-f]{64}$/.test(token)) notFound();
  const [i] = await getDb()
    .select()
    .from(creatorInvites)
    .where(
      and(
        eq(creatorInvites.digest, digest(token)),
        gt(creatorInvites.expiresAt, new Date()),
      ),
    );
  if (!i) notFound();
  const u = await currentUser();
  return (
    <Shell>
      <Container>
        <section className="crm-sheet">
          <h1>Activar acceso de creador</h1>
          <p>
            Presenta tu canal, verifica su titularidad y organiza torneos para
            tu comunidad.
          </p>
          <form className="op-form" action={accept}>
            <input type="hidden" name="token" value={token} />
            <label>
              Correo invitado
              <input
                type="email"
                required
                name="email"
                defaultValue={u?.email}
              />
            </label>
            <label>
              Alias del canal
              <input name="nick" required defaultValue={u?.player?.nick} />
            </label>
            {!u && (
              <label>
                Contraseña nueva
                <input
                  name="pw"
                  type="password"
                  minLength={10}
                  required
                  autoComplete="new-password"
                />
              </label>
            )}
            <p>{(await searchParams).error}</p>
            <button className="cta">Activar invitación</button>
          </form>
        </section>
      </Container>
    </Shell>
  );
}
