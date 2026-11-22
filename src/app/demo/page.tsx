import Link from "next/link";
import { notFound } from "next/navigation";
import { Shell } from "@/components/shell";
import { Container } from "@/components/ui";
import { visibleGames } from "@/components/site";
import { isCreatorDemo, previewRoles } from "@/lib/creator-demo";
import { getDb } from "@/db";
import { tournaments, clubs, players } from "@/db/schema";
import { count, eq, ne } from "drizzle-orm";
export const metadata = { title: "Explorar la demo de FASE1" };
export const dynamic = "force-dynamic";
const roles = [
  ["vigilia", "Revisar la final como Vigilia Norte"],
  ["senda", "Ver la final desde Senda Polar"],
  ["capitanValorant", "Gestionar a Oxygen en el Open de VALORANT"],
  ["capitanLol", "Convocar a Melilla para la Copa del Estrecho"],
  ["capitan", "Confirmar el check-in de KORVAX y gestionar invitaciones"],
  ["korvaxJugador", "Hablar como KVX_Rift en el showmatch"],
  ["melillaJugador", "Responder como MT_Echo en el showmatch"],
  ["creadora", "Gestionar las copas de Vega Live"],
  ["organizacion", "Revisar solicitudes, resultados y publicaciones"],
] as const;
export default async function Demo() {
  if (!isCreatorDemo()) notFound();
  const db = getDb();
  const [games, [events], [teams], [roster]] = await Promise.all([
    visibleGames(),
    db
      .select({ n: count() })
      .from(tournaments)
      .where(ne(tournaments.status, "draft")),
    db
      .select({ n: count() })
      .from(clubs)
      .where(eq(clubs.admission, "approved")),
    db.select({ n: count() }).from(players),
  ]);
  return (
    <Shell>
      <Container className="landing-wrap">
        <header className="feature-panel">
          <div>
            <p className="overline">Demo local · datos de ejemplo</p>
            <h1>
              Dentro de <em>FASE1.</em>
            </h1>
            <p>
              {games.length} circuitos · {events.n} torneos · {teams.n} clubes
              admitidos · {roster.n} fichas de jugador.
            </p>
            <Link className="cta" href="/">
              Ver la portada ↗
            </Link>
          </div>
        </header>
        <section className="hub-panel">
          <p className="overline">Temporada de apertura</p>
          <h2>Recorre los circuitos</h2>
          <Link className="cta secondary" href="/demo/piloto">Piloto de cuatro clubes · capitanías y ADMIN ↗</Link>
          <Link className="cta secondary" href="/valorant/torneos/masters-medianoche?vista=cuadro#edicion">Masters de Medianoche · 16 clubes invitados ↗</Link>
          <div className="hub-stack">
            {games.map((g) => (
              <div className="rule-block" key={g.id}>
                <h3>
                  <Link href={"/" + g.slug}>{g.name} ↗</Link>
                </h3>
                <div className="demo-actions">
                  {[
                    ["torneos", "Torneos"],
                    ["calendario", "Calendario"],
                    ["clasificacion", "Puntos de temporada"],
                    ["estadisticas", "Rankings y resultados"],
                    ["normativa", "Reglamento"],
                  ].map(([path, label]) => (
                    <Link key={path} href={"/" + g.slug + "/" + path}>
                      {label}
                    </Link>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </section>
        <section className="hub-panel">
          <p className="overline">Accesos de prueba</p>
          <h2>Entra con un papel distinto</h2>
          <ul className="room-index">
            {roles.map(([id, action]) => (
              <li key={id}>
                <Link
                  href={
                    "/entrar?perfil=" +
                    id +
                    (id === "organizacion" ? "&next=/admin" : "")
                  }
                >
                  <span>
                    <b>{previewRoles[id].label}</b>
                    <small>{action}</small>
                  </span>
                  <strong>Entrar ↗</strong>
                </Link>
              </li>
            ))}
          </ul>
        </section>
        <section className="hub-panel">
          <h2>Comunidad y partners</h2>
          <div className="demo-actions">
            {[
              ["/demo/creadores", "Recorrido de Copa Órbita"],
              ["/clubes", "Clubes"],
              ["/jugadores", "Jugadores"],
              ["/noticias", "Noticias"],
              ["/alta", "Alta de club"],
              ["/#marcas", "Publicidad"],
              ["/contacto?tipo=patrocinio#marcas", "Presentar una marca"],
              ["/sobre-nosotros", "Mesa de Clubes"],
            ].map(([href, label]) => (
              <Link href={href} key={href}>
                {label}
              </Link>
            ))}
          </div>
        </section>
      </Container>
    </Shell>
  );
}
