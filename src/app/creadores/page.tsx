import { channelProof } from "@/lib/creator-verification";
import Link from "next/link";
import { desc, eq } from "drizzle-orm";
import { Radio, Mic2, CalendarDays, ArrowUpRight } from "lucide-react";
import { Shell } from "@/components/shell";
import { Container } from "@/components/ui";
import { visibleGames } from "@/components/site";
import { Flash } from "@/components/flash";
import { currentUser } from "@/lib/auth";
import { getDb } from "@/db";
import { creatorProfiles, tournaments, games } from "@/db/schema";
import {
  applyCreator,
  creatorTournament,
  creatorPhase,
} from "../comunidad/actions";
export const metadata = { title: "Creadores" };
export default async function Creadores({
  searchParams,
}: {
  searchParams: Promise<{ ok?: string; error?: string }>;
}) {
  const u = await currentUser(),
    db = getDb();
  const [profile] = u
    ? await db
        .select()
        .from(creatorProfiles)
        .where(eq(creatorProfiles.userId, u.id))
    : [];
  const gs = await visibleGames();
  const own =
    profile?.status === "approved"
      ? await db
          .select({ t: tournaments, game: games.slug })
          .from(tournaments)
          .innerJoin(games, eq(games.id, tournaments.gameId))
          .where(eq(tournaments.creatorId, u!.id))
          .orderBy(desc(tournaments.startsAt))
      : [];
  return (
    <Shell active="creadores">
      <Container className="landing-wrap">
        <header className="feature-panel studio">
          <div>
            <p className="overline">
              <Radio size={16} /> Programa de creadores
            </p>
            <h1>
              Tu comunidad.
              <br />
              <em>Tu torneo.</em>
            </h1>
            <p>
              Organiza un Open para los equipos de tu canal. FASE1 revisa tu
              solicitud y te da acceso a la mesa de competición.
            </p>
            <Link
              href={u ? "#estudio" : "/entrar?next=/creadores"}
              className="cta"
            >
              {u ? "Ir a mi estudio" : "Solicitar verificación"}{" "}
              <ArrowUpRight size={17} />
            </Link>
          </div>
          <Mic2 className="feature-icon" aria-hidden="true" />
        </header>
        <section className="studio-example">
          <div>
            <p className="overline">Ejemplo de formato</p>
            <h2>Copa del chat</h2>
            <p>
              Ocho equipos de la comunidad, cuartos al mejor de uno y check-in
              antes del directo.
            </p>
          </div>
          <CalendarDays size={42} aria-hidden="true" />
        </section>
        <section id="estudio" className="op-card">
          <h2>Mi estudio</h2>
          <Flash {...await searchParams} />
          {!u ? (
            <p>
              <Link className="link" href="/alta?modo=invitacion">Activa la invitación de tu club</Link>{" "}
              o{" "}
              <Link className="link" href="/entrar?next=/creadores">
                entra con tu cuenta
              </Link>{" "}
              para presentar tu canal.
            </p>
          ) : !u.player ? <p>Tu club está pendiente de admisión. Consulta su solicitud en <Link className="link" href="/equipo">Mi equipo</Link>.</p> : profile?.status === "approved" ? (
            <>
              <p>
                Canal verificado · Puedes publicar torneos para tu comunidad.
              </p>
              <form className="op-form" action={creatorTournament}>
                <label>
                  Nombre del torneo
                  <input name="name" required maxLength={100} />
                </label>
                <label>
                  Juego
                  <select name="gameId">
                    {gs.map((g) => (
                      <option key={g.id} value={g.id}>
                        {g.name}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  Plazas
                  <input
                    name="slots"
                    type="number"
                    min={2}
                    max={128}
                    defaultValue={8}
                    required
                  />
                </label>
                <label>
                  Formato
                  <select name="bestOf">
                    <option value="1">BO1</option>
                    <option value="3">BO3</option>
                    <option value="5">BO5</option>
                  </select>
                </label>
                {[
                  ["close", "Cierre de inscripción"],
                  ["checkin", "Cierre de check-in"],
                  ["start", "Inicio"],
                ].map(([k, v]) => (
                  <label key={k}>
                    {v} (UTC)
                    <input type="datetime-local" name={k} required />
                  </label>
                ))}
                <label className="full">
                  Reglamento
                  <textarea name="rules" maxLength={10000} required />
                </label>
                <button className="cta">Publicar mi torneo</button>
              </form>
              <h3>Mis torneos</h3>
              {own.map(({ t, game }) => (
                <form action={creatorPhase} key={t.id} className="op-row">
                  <input type="hidden" name="id" value={t.id} />
                  <Link
                    className="link"
                    href={"/" + game + "/torneos/" + t.slug}
                  >
                    {t.name}
                  </Link>
                  {t.status === "registration" && (
                    <button
                      className="cta secondary"
                      name="phase"
                      value="freeze"
                    >
                      Abrir check-in
                    </button>
                  )}
                  {t.status === "checkin" && (
                    <button
                      className="cta secondary"
                      name="phase"
                      value="bracket"
                    >
                      Publicar cuadro
                    </button>
                  )}
                </form>
              ))}
            </>
          ) : profile?.status === "pending" ? (
            <div>
              <p>
                Canal en revisión. Añade temporalmente{" "}
                <code>{channelProof(u.id, profile.channel)}</code> a la
                biografía de tu canal para demostrar que lo gestionas.
              </p>
              <p>
                Cuando FASE1 valide la titularidad y la propuesta, se abrirá tu
                estudio.
              </p>
            </div>
          ) : (
            <form action={applyCreator} className="op-form">
              {profile?.status === "rejected" && (
                <p className="full">
                  Solicitud rechazada. Puedes presentar una nueva propuesta.
                </p>
              )}
              <label>
                Enlace público del canal
                <input
                  type="url"
                  name="channel"
                  placeholder="https://"
                  maxLength={400}
                  required
                />
              </label>
              <label>
                Seguidores actuales
                <input
                  type="number"
                  min={0}
                  max={2147483647}
                  name="followers"
                  required
                />
              </label>
              <label className="full">
                ¿Qué torneo quieres organizar?
                <textarea
                  name="proposal"
                  minLength={15}
                  maxLength={1200}
                  required
                />
              </label>
              <button className="cta">Enviar canal a revisión</button>
            </form>
          )}
        </section>
      </Container>
    </Shell>
  );
}
