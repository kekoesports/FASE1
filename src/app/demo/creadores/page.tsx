import { notFound } from "next/navigation";
import Link from "next/link";
import { and, eq, ne } from "drizzle-orm";
import { getDb } from "@/db";
import {
  clubs,
  creatorProfiles,
  registrations,
  tournaments,
  users,
} from "@/db/schema";
import { Shell } from "@/components/shell";
import { Container } from "@/components/ui";
import { isCreatorDemo, copaPath, previewRoles } from "@/lib/creator-demo";
export const dynamic = "force-dynamic";
export default async function Demo() {
  if (!isCreatorDemo()) notFound();
  const db = getDb();
  const [[open], [pulso], [korvax]] = await Promise.all([
    db
      .select({ id: tournaments.id })
      .from(tournaments)
      .where(eq(tournaments.slug, "copa-orbita-ii")),
    db
      .select({ status: creatorProfiles.status })
      .from(creatorProfiles)
      .innerJoin(users, eq(users.id, creatorProfiles.userId))
      .where(eq(users.email, previewRoles.canal.email)),
    db
      .select({ status: registrations.status })
      .from(registrations)
      .innerJoin(clubs, eq(clubs.id, registrations.clubId))
      .innerJoin(tournaments, eq(tournaments.id, registrations.tournamentId))
      .where(
        and(
          eq(clubs.slug, "korvax"),
          eq(tournaments.slug, "copa-orbita-ii"),
          ne(registrations.status, "withdrawn"),
        ),
      ),
  ]);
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
          <h2>Jornadas semanales</h2><p>Prueba el GSL de CS2 o sigue la liga de cuatro clubes de League of Legends. Desde el cuadro, cada capitanía puede abrir su sala privada.</p><div className="demo-actions"><Link href="/counter-strike-2/torneos/gsl-semanal?vista=cuadro">GSL de CS2</Link><Link href="/league-of-legends/torneos/liga-de-grupos?vista=cuadro">Liga de grupos</Link><Link href="/entrar?perfil=capitan&next=/counter-strike-2/torneos/gsl-semanal%3Fvista%3Dcuadro">Entrar con KORVAX</Link><Link href="/entrar?perfil=rivalMelillaCs">Entrar con Melilla</Link></div></section><section className="op-card"><h2>Verificar un canal</h2>
          <p>
            {pulso?.status === "approved"
              ? "Organización ha verificado el canal de Pulso Live. Entra como Pulso para ver su estudio y el formulario de publicación."
              : pulso?.status === "pending"
                ? "Pulso Live está en revisión. Compara el código de su biografía y la audiencia con su solicitud. Desde organización puedes aprobar el canal."
                : "Entra como Pulso para consultar el estado de la solicitud de su canal."}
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
            {korvax
              ? "KORVAX figura en la lista de clubes de Copa Órbita II. Consulta su plaza en la ficha del torneo."
              : "KORVAX ya está admitido y tiene cinco titulares. Entra como capitán, elige los cinco y confirma la inscripción en Copa Órbita II."}
          </p>
          {open && (
            <Link href={copaPath + "-ii?vista=participantes#edicion"} className="link">
              Ver la ficha de Copa Órbita II ↗
            </Link>
          )}
          {open && (
            <Link
              className="cta"
              href={"/entrar?perfil=capitan&next=/cuenta/inscribir/" + open.id}
            >
              {korvax ? "Ver inscripción de KORVAX ↗" : "Inscribir a KORVAX ↗"}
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
            <Link href="/counter-strike-2/torneos/showmatch-orbita">Ver Showmatch Órbita</Link>
            <Link href="/entrar?perfil=korvaxJugador">Probar chat como KVX_Rift</Link>
            <Link href="/entrar?perfil=melillaJugador">Probar chat como MT_Echo</Link>
            <Link href={copaPath + "?vista=cuadro#edicion"}>Ver el cuadro</Link>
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
