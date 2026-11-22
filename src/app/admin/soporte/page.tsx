import {assistReset} from "@/lib/recovery";
import Link from "next/link";
import { and, desc, eq, sql } from "drizzle-orm";
import { z } from "zod";
import { requirePermission, back } from "@/lib/guard";
import { getDb } from "@/db";
import { helpRatings,supportFaq, games, tournaments } from "@/db/schema";
import { SupportDesk } from "@/components/support-desk";
import { FaqForm } from "./faq-form";
import { Flash } from "@/components/flash";
const path = "/admin/soporte";
async function assist(f:FormData){
  "use server";
  const u=await requirePermission("disputes.resolve");
  const done=await assistReset(getDb(),u.id,Number(f.get("ticket")));
  back(path,done?"ok":"error",done?"Enlace encolado para el correo registrado de la capitanía.":"Revisa el expediente, el rol o el límite de solicitudes.");
}
async function save(f: FormData) {
  "use server";
  await requirePermission("rules.publish");
  const v = z
    .object({
      question: z.string().trim().min(4).max(160),
      answer: z.string().trim().min(8).max(1800),
      source: z
        .string()
        .regex(/^\/(?!\/)[^\\\s]*$/)
        .max(400),
      scope: z.string().min(1).max(150),
    })
    .safeParse(Object.fromEntries(f));
  if (!v.success) back(path, "error", "Revisa los textos y el enlace interno.");
  const db = getDb(),
    d = v.data;
  await db.transaction(async (tx) => {
    await tx.execute(
      sql`select pg_advisory_xact_lock(hashtext(${d.scope + "|" + d.question.toLowerCase()}))`,
    );
    const [old] = await tx
      .select()
      .from(supportFaq)
      .where(
        and(eq(supportFaq.scope, d.scope), eq(supportFaq.question, d.question)),
      )
      .orderBy(desc(supportFaq.revision))
      .limit(1);
    const published = f.has("publish");
    if (published)
      await tx
        .update(supportFaq)
        .set({ published: false })
        .where(
          and(
            eq(supportFaq.scope, d.scope),
            eq(supportFaq.question, d.question),
          ),
        );
    await tx
      .insert(supportFaq)
      .values({ ...d, published, revision: (old?.revision ?? 0) + 1 });
  });
  back(path, "ok", "Versión guardada.");
}
async function retire(f: FormData) {
  "use server";
  await requirePermission("rules.publish");
  await getDb()
    .update(supportFaq)
    .set({ published: false })
    .where(eq(supportFaq.id, Number(f.get("id"))));
  back(path, "ok", "Respuesta retirada.");
}
export default async function Desk({
  searchParams,
}: {
  searchParams: Promise<{ ok?: string; error?: string }>;
}) {
  const u = await requirePermission("disputes.resolve"),
    db = getDb();
  const [feedback,items, gs, ts] = await Promise.all([
    db.select({all:sql<number>`count(*)::int`,resolved:sql<number>`count(*) filter(where resolved)::int`}).from(helpRatings),
    db.select().from(supportFaq).orderBy(desc(supportFaq.id)),
    db.select().from(games),
    db
      .select({
        slug: tournaments.slug,
        name: tournaments.name,
        game: games.slug,
      })
      .from(tournaments)
      .innerJoin(games, eq(games.id, tournaments.gameId)),
  ]);
  return (
    <>
      <h1>Atención a la competición</h1>
      <Flash {...await searchParams} />
      <details><summary>Recuperar acceso de una capitanía</summary><form className="op-form" action={assist}><label>Número de ticket de la capitanía<input name="ticket" type="number" min="1" required/></label><button className="cta">Enviar enlace al correo registrado</button></form></details>
      <section className="crm-sheet"><h2>¿Cuánto resuelve KEKO?</h2>{feedback[0].all?<p><b>{feedback[0].resolved} de {feedback[0].all}</b> valoraciones indican que la duda quedó resuelta ({Math.round(100*feedback[0].resolved/feedback[0].all)} %). {feedback[0].all-feedback[0].resolved} pidieron más ayuda.</p>:<p>Aún no hay valoraciones de respuestas.</p>}<p>Solo cuentan las valoraciones voluntarias. Cada navegador puede actualizar su voto para una misma versión de la respuesta.</p></section>
      <SupportDesk embedded staff />
      {u.role === "admin" && (
        <>
          <Link className="link" href="/admin/creadores-invitados">
            Invitaciones para streamers ↗
          </Link>
          <section className="crm-sheet">
            <h2>Respuestas de ayuda rápida</h2>
            <FaqForm
              action={save}
              scopes={[
                { id: "global", name: "Todo FASE1" },
                ...gs.map((g) => ({ id: g.slug, name: g.name })),
                ...ts.map((t) => ({ id: t.game + "/" + t.slug, name: t.name })),
              ]}
              items={items}
            />
            {items
              .filter((i) => i.published)
              .map((i) => (
                <form key={i.id} action={retire}>
                  <input type="hidden" name="id" value={i.id} />
                  <span>
                    {i.question} · v{i.revision}{" "}
                  </span>
                  <button className="link">Retirar</button>
                </form>
              ))}
          </section>
        </>
      )}
    </>
  );
}

export const metadata={title:"Soporte · Panel"};
