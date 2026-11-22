import Link from "next/link";
import { z } from "zod";
import { Shell } from "@/components/shell";
import { Container } from "@/components/ui";
import { Flash } from "@/components/flash";
import { getDb } from "@/db";
import { partnerInquiries } from "@/db/schema";
import { redirect } from "next/navigation";
export const metadata = { title: "Contacto" };
const inquiry = z.object({
  brand: z.string().trim().min(2).max(100),
  email: z.email().max(254),
  proposal: z.string().trim().min(15).max(1600),
});
async function contact(form: FormData) {
  "use server";
  const data = inquiry.safeParse(Object.fromEntries(form));
  if (!data.success)
    redirect(
      "/contacto?error=Revisa+la+marca%2C+el+correo+y+la+propuesta.#marcas",
    );
  if (!form.get("website"))
    await getDb().insert(partnerInquiries).values(data.data);
  redirect("/contacto?ok=Propuesta+recibida+por+organizaci%C3%B3n.#marcas");
}
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ interes?: string; ok?: string; error?: string }>;
}) {
  const sp = await searchParams;
  return (
    <Shell>
      <Container className="landing-wrap">
        <h1 className="display-title">
          Contacto<i>.</i>
        </h1>
        <section id="marcas" className="partner-contact">
          <div>
            <p className="overline">Patrocinios</p>
            <h2>Tu marca en FASE1.</h2>
            <p>
              Cuéntale a Mesa de Clubes qué ofreces a los equipos, en qué juego
              quieres aparecer y en qué fechas te interesa colaborar.
            </p>
          </div>
          <form action={contact} className="op-form">
            <Flash ok={sp.ok} error={sp.error} />
            <label>
              Marca
              <input
                name="brand"
                autoComplete="organization"
                required
                minLength={2}
                maxLength={100}
              />
            </label>
            <label>
              Correo de contacto
              <input
                name="email"
                type="email"
                autoComplete="email"
                required
                maxLength={254}
              />
            </label>
            <label>
              Propuesta
              <textarea
                name="proposal"
                minLength={15}
                maxLength={1600}
                required
                defaultValue={
                  sp.interes
                    ? "Me interesa " + sp.interes.slice(0, 70) + ". "
                    : ""
                }
              />
            </label>
            <label hidden aria-hidden="true">
              Sitio web
              <input tabIndex={-1} autoComplete="off" name="website" />
            </label>
            <small className="full">Organización utilizará tu correo para gestionar esta propuesta. <a className="link" href="/privacidad">Privacidad ↗</a></small>
          <button className="cta">Enviar propuesta</button>
          </form>
        </section>
        <div className="op-card">
          <h2>Consultas sobre un torneo</h2>
          <p>
            Consulta sus fechas, plazas y reglamento en la ficha de la
            competición.
          </p>
          <h2>Revisión de resultados</h2>
          <p>
            El capitán puede reclamar el marcador desde{" "}
            <Link href="/cuenta">Mi cuenta</Link>. El árbitro recibe la
            reclamación en el panel de organización.
          </p>
        </div>
      </Container>
    </Shell>
  );
}
