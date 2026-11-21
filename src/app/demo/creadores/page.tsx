import { notFound } from "next/navigation";
import Link from "next/link";
import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { tournaments } from "@/db/schema";
import { Shell } from "@/components/shell";
import { Container } from "@/components/ui";
import { isCreatorDemo, copaPath } from "@/lib/creator-demo";
export const dynamic = "force-dynamic";
export default async function Demo() {
  if (!isCreatorDemo()) notFound();
  const [open] = await getDb()
    .select({ id: tournaments.id })
    .from(tournaments)
    .where(eq(tournaments.slug, "copa-orbita-ii"));
  return (
    <Shell>
      <Container className="landing-wrap">
        <header className="feature-panel">
          <div>
            <p className="overline">Demostración local · CS2</p>
            <h1>
              Dentro de <em>Copa Órbita.</em>
            </h1>
            <p>
              Vega Live organiza. Cuatro clubes compiten. Puedes consultar la
              edición terminada y ensayar las altas en la siguiente con cuentas
              ficticias.
            </p>
            <Link className="cta" href={copaPath}>
              Ver la copa finalizada ↗
            </Link>
          </div>
        </header>
        <section className="op-card">
          <h2>Verificar un canal</h2>
          <p>
            Vega Live ya está verificada. Pulso Live tiene una solicitud
            pendiente para que pruebes la revisión. Compara el código de su
            biografía con el del panel y aprueba su canal. Después entra como
            Pulso para abrir su estudio.
          </p>
          <div className="demo-actions">
            <Link href="/demo/canal">Ver biografía simulada</Link>
            <Link href="/entrar?perfil=organizacion">
              Revisar como organización
            </Link>
            <Link href="/entrar?perfil=canal">Entrar como Pulso</Link>
          </div>
        </section>
        <section className="op-card">
          <h2>Admitir a un club y destacar un partner</h2>
          <p>
            Desde Atlas Academy, envía la presentación del equipo. En
            Solicitudes y partners, abre su solicitud, marca «Destacar como
            partner» y aprueba. El distintivo aparece en Clubes.
          </p>
          <div className="demo-actions">
            <Link href="/entrar?perfil=academia">
              Solicitar con Atlas Academy
            </Link>
            <Link href="/entrar?perfil=organizacion">Revisar el club</Link>
            <Link href="/clubes">Ver partners</Link>
          </div>
        </section>
        <section className="op-card">
          <h2>Inscribir al partner KORVAX</h2>
          <p>
            KORVAX ya está admitido y tiene cinco titulares. Entra como capitán,
            elige los cinco y confirma la inscripción en Copa Órbita II.
          </p>
          {open && (
            <Link
              className="cta"
              href={"/entrar?perfil=capitan&next=/cuenta/inscribir/" + open.id}
            >
              Inscribir a KORVAX ↗
            </Link>
          )}
        </section>
        <section className="op-card" id="patrocinio">
          <h2>SOCIALPRO · Patrocinio de ejemplo</h2>
          <p>
            La agencia de intermediación entre marcas de gaming y creadores
            figura en esta maqueta como patrocinador de la copa. Los clubes, su
            condición de partner y los resultados forman parte de la
            demostración.
          </p>
          <div className="demo-actions">
            <Link href={copaPath + "#cuadro"}>Ver el cuadro</Link>
            <Link href="/counter-strike-2/estadisticas">
              Estadísticas de CS2
            </Link>
            <Link href="/entrar?perfil=creadora">Estudio de Vega Live</Link>
            <Link href="/entrar?perfil=organizacion&next=/admin/banners">
              Editar los banners
            </Link>
          </div>
        </section>
      </Container>
    </Shell>
  );
}
