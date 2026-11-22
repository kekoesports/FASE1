import Link from "next/link";
import { z } from "zod";
import { and, eq, gt, sql } from "drizzle-orm";
import { Shell } from "@/components/shell";
import { Container } from "@/components/ui";
import { Flash } from "@/components/flash";
import { getDb } from "@/db";
import { partnerInquiries } from "@/db/schema";
import { back } from "@/lib/guard";
import { pageMeta } from "@/lib/seo";
import { contactTopics, isContactTopic } from "@/lib/contact-topics";
export const metadata = pageMeta(
  "Contacto con organización",
  "Consulta sobre FASE1, presenta una colaboración, envía sugerencias o habla con el equipo de patrocinios.",
  "/contacto",
);
const schema = z.object({
  brand: z.string().trim().min(2).max(100),
  email: z
    .email()
    .max(254)
    .transform((v) => v.toLowerCase()),
  proposal: z.string().trim().min(15).max(1600),
});
async function send(form: FormData) {
  "use server";
  const topic = form.get("topic");
  if (!isContactTopic(topic))
    back("/contacto", "error", "Elige el motivo del contacto.");
  const path = "/contacto?tipo=" + topic;
  const data = schema.safeParse(Object.fromEntries(form));
  if (!data.success)
    back(
      path,
      "error",
      "Comprueba el nombre, el correo y el mensaje de al menos 15 caracteres.",
    );
  if (!form.get("website")) {
    const { email } = data.data;
    const accepted = await getDb().transaction(async (tx) => {
      await tx.execute(
        sql`select pg_advisory_xact_lock(hashtext(${"contacto:" + email}))`,
      );
      const recent = await tx
        .select({ id: partnerInquiries.id })
        .from(partnerInquiries)
        .where(
          and(
            eq(partnerInquiries.email, email),
            gt(partnerInquiries.createdAt, new Date(Date.now() - 3600000)),
          ),
        )
        .limit(3);
      if (recent.length >= 3) return false;
      await tx.insert(partnerInquiries).values({ ...data.data, topic });
      return true;
    });
    if (!accepted)
      back(
        path,
        "error",
        "Has enviado varias consultas. Vuelve a intentarlo en una hora.",
      );
  }
  back(
    path,
    "ok",
    topic === "patrocinio"
      ? "Propuesta recibida por organización."
      : "Mensaje recibido por organización.",
  );
}
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{
    tipo?: string;
    interes?: string;
    ok?: string;
    error?: string;
  }>;
}) {
  const sp = await searchParams,
    topic = isContactTopic(sp.tipo)
      ? sp.tipo
      : sp.interes
        ? "patrocinio"
        : "general",
    entry = contactTopics[topic];
  return (
    <Shell>
      <Container className="landing-wrap">
        <h1 className="display-title">Contacto</h1>
        <nav className="contact-tabs" aria-label="Motivo de contacto">
          {Object.entries(contactTopics).map(([k, t]) => (
            <Link
              key={k}
              aria-current={topic === k ? "page" : undefined}
              href={"/contacto?tipo=" + k}
            >
              {t.label}
            </Link>
          ))}
        </nav>
        <section id="marcas" className="partner-contact">
          <div>
            <h2>{entry.title}</h2>
            <p>{entry.description}</p>
            <p>
              Para un problema durante un encuentro, abre el reporte desde la
              sala. Así el árbitro recibe el partido y los equipos afectados.
            </p>
          </div>
          <form key={topic} action={send} className="op-form">
            <Flash ok={sp.ok} error={sp.error} />
            <input type="hidden" name="topic" value={topic} />
            <label>
              {topic === "patrocinio" ? "Marca" : "Nombre o alias"}
              <input name="brand" minLength={2} maxLength={100} required />
            </label>
            <label>
              Correo de contacto
              <input
                type="email"
                name="email"
                autoComplete="email"
                maxLength={254}
                required
              />
            </label>
            <label>
              {topic === "patrocinio" ? "Propuesta" : "Mensaje"}
              <textarea
                name="proposal"
                defaultValue={
                  topic === "patrocinio" && sp.interes
                    ? "Me interesa " + sp.interes.slice(0, 100) + ". "
                    : ""
                }
                minLength={15}
                maxLength={1600}
                required
              />
            </label>
            <label hidden aria-hidden="true">
              Sitio web
              <input name="website" tabIndex={-1} autoComplete="off" />
            </label>
            <small>
              Organización recibirá tus datos para atender este mensaje.{" "}
              <Link className="link" href="/privacidad">
                Política de privacidad ↗
              </Link>
            </small>
            <button className="cta">
              {topic === "patrocinio" ? "Enviar propuesta" : "Enviar mensaje"}
            </button>
          </form>
        </section>
      </Container>
    </Shell>
  );
}
