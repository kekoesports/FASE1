import { redirect } from "next/navigation";
import { randomBytes, createHash } from "node:crypto";
import { z } from "zod";
import { eq, gt, sql } from "drizzle-orm";
import { getDb } from "@/db";
import { creatorInvites } from "@/db/schema";
import { requirePermission, back } from "@/lib/guard";
import Link from "next/link";
const path = "/admin/creadores-invitados";
async function issue(f: FormData) {
  "use server";
  const u = await requirePermission("users.manage");
  const email = z
    .email()
    .safeParse(String(f.get("email")).trim().toLowerCase());
  if (!email.success) back(path, "error", "Introduce un correo válido.");
  const token = randomBytes(32).toString("hex");
  await getDb().transaction(async (tx) => {
    await tx.execute(
      sql`select pg_advisory_xact_lock(hashtext(${email.data}))`,
    );
    await tx.delete(creatorInvites).where(eq(creatorInvites.email, email.data));
    await tx
      .insert(creatorInvites)
      .values({
        email: email.data,
        digest: createHash("sha256").update(token).digest("hex"),
        expiresAt: new Date(Date.now() + 72 * 3600000),
        issuedBy: u.id,
      });
  });
  redirect(path + "?invite=" + token);
}
async function revoke(f: FormData) {
  "use server";
  await requirePermission("users.manage");
  await getDb()
    .delete(creatorInvites)
    .where(eq(creatorInvites.digest, String(f.get("id"))));
  back(path, "ok", "Invitación revocada.");
}
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ correo?:string;invite?: string; ok?: string; error?: string }>;
}) {
  await requirePermission("users.manage");
  const q = await searchParams;
  const list = await getDb()
    .select()
    .from(creatorInvites)
    .where(gt(creatorInvites.expiresAt, new Date()));
  return (
    <>
      <h1>Invitaciones para streamers</h1>
      <p>
        La invitación permite presentar un canal sin crear un club. Organización
        verifica la titularidad antes de habilitar torneos.
      </p>
      <form className="op-form" action={issue}>
        <label>
          Correo del streamer
          <input name="email" defaultValue={q.correo??""} type="email" required />
        </label>
        <button className="cta">Crear invitación de 72 horas</button>
      </form>
      {q.error || q.ok}
      {q.invite && /^[0-9a-f]{64}$/.test(q.invite) && (
        <div className="crm-sheet">
          <h2>Enlace para compartir</h2>
          <Link className="link" href={"/creadores/invitacion/" + q.invite}>
            Activar invitación de creador ↗
          </Link>
        </div>
      )}
      {list.map((i) => (
        <form key={i.digest} action={revoke}>
          <input type="hidden" name="id" value={i.digest} />
          {i.email} · <button className="link">Revocar</button>
        </form>
      ))}
    </>
  );
}

export const metadata={title:"Invitaciones de creadores · Panel"};
