import {TournamentCapacity} from "@/components/tournament-capacity";
import "./creadores.css";
import {RoomMonitor} from "@/components/room-monitor";
import {pageMeta} from "@/lib/seo";
import {CreatorDirectory} from "@/components/creator-directory";
import {PrizeEditor} from "@/components/prize-editor";
import {PrizeFields} from "@/components/edition-prizes";
import {CommunityLab} from "@/components/community-lab";
import { channelProof } from "@/lib/creator-verification";
import Link from "next/link";
import { desc, eq } from "drizzle-orm";
import { Radio, Mic2, ArrowUpRight } from "lucide-react";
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
export const metadata=pageMeta("Creadores del circuito","Descubre a los creadores de los clubes y organiza torneos de esports para tu comunidad.","/creadores");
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
  const approved = profile?.status === "approved",
    pending = profile?.status === "pending";
  return (
    <Shell active="creadores">
      {approved && <RoomMonitor intervalMs={30000}/>}
      <Container className="landing-wrap creator-page">
        <header className="feature-panel studio creator-studio">
          <div>
            <p className="overline">
              <Radio size={16} /> Programa de creadores
            </p>
            <h1>
              Crea tu propio torneo<br/><em>para tu comunidad.</em>
            </h1>
            <p>
              Organiza una copa para los clubes de tu comunidad. Presenta tu
              canal para que el equipo de FASE1 verifique que lo gestionas.
            </p>
            <a href="#comunidad" className="cta">Crear un evento para mis fans ↗</a> <Link
              href={u ? "#canal" : "/entrar?next=/creadores"}
              className="cta secondary"
            >
              {!u
                ? "Entrar para presentar mi canal"
                : !u.player
                  ? "Ver estado de mi club"
                  : approved
                    ? "Gestionar mis torneos"
                    : pending
                      ? "Ver mi solicitud"
                      : "Solicitar verificación"}{" "}
              <ArrowUpRight size={17} />
            </Link>
          </div>
          <Mic2 className="feature-icon" aria-hidden="true" />
        <Link className="link" href="/media-kit">Recursos para retransmitir ↗</Link></header>
        <ol className="creator-steps" aria-label="Cómo organizar un torneo">
          <li aria-current={!approved && !pending ? "step" : undefined}>
            <strong>Presenta tu canal</strong>
            <p>
              Comparte el enlace, los seguidores actuales y tu idea para la
              copa.
            </p>
          </li>
          <li aria-current={pending ? "step" : undefined}>
            <strong>Verifica la titularidad</strong>
            <p>
              Añade el código de FASE1 a tu biografía. Organización revisará la
              solicitud.
            </p>
          </li>
          <li aria-current={approved ? "step" : undefined}>
            <strong>Publica tu torneo</strong>
            <p>
              Elige juego y fechas para 16 o 40 clubes. Los capitanes inscribirán a sus
              equipos.
            </p>
          </li>
        </ol>
        <Flash {...await searchParams} />{approved&&<nav className="stage-tabs" aria-label="Panel del creador"><a href="#comunidad">Retos para fans</a><a href="#canal">Organizar copa y premios</a><a href="#mis-ediciones">Gestionar ediciones</a></nav>}<CommunityLab verified={approved} channel={profile?.channel}/><section id="canal" data-channel-state={pending?"pending":approved?"approved":"new"} className="op-card creator-form">
          <h2>
            {approved
              ? "Gestión de mis torneos"
              : pending
                ? "Estado de la solicitud"
                : "Verificación de canal"}
          </h2>

          {!u ? (
            <p>
              <Link className="link" href="/alta?modo=invitacion">
                Activa la invitación de tu club
              </Link>{" "}
              o{" "}
              <Link className="link" href="/entrar?next=/creadores">
                entra con tu cuenta
              </Link>{" "}
              para presentar tu canal.
            </p>
          ) : !u.player ? (
            <p>
              Tu club está pendiente de admisión. Consulta su solicitud en{" "}
              <Link className="link" href="/equipo">
                Mi equipo
              </Link>
              .
            </p>
          ) : profile?.status === "approved" ? (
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
                <TournamentCapacity/>
                <label>
                  Serie de eliminatorias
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
          <PrizeFields/>
                <button className="cta">Publicar mi torneo</button>
              </form>
              <h3 id="mis-ediciones">Mis torneos</h3>
              {own.map(({ t, game }) => (
                <div key={t.id}>{t.status==="registration"&&<PrizeEditor id={t.id} prizes={t.prizes}/>}<form action={creatorPhase} className="op-row">
                  <input type="hidden" name="id" value={t.id} />
                  <Link
                    className="link"
                    href={"/" + game + "/torneos/" + t.slug}
                  >
                    {t.name}
                  </Link>
                  {t.status === "registration" && (
                    <button
                      className="cta"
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
                </form></div>
              ))}
            </>
          ) : profile?.status === "pending" ? (
            <div>
              <p>
                Añade este código temporal a la biografía de tu canal para acreditar la titularidad.
                <code className="channel-proof">{channelProof(u.id, profile.channel)}</code>
              </p>
              <p>
                Cuando FASE1 apruebe la propuesta podrás crear el torneo desde
                esta página.
              </p>
            </div>
          ) : (
            profile?.status==="revoked" ? <p>Organización ha retirado el acceso del canal. Puedes consultar tu caso en soporte.</p> : <form action={applyCreator} className="op-form">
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
              <small className="full">Organización revisará tu canal y tu propuesta. Si se aprueba y eres miembro adulto de un club admitido, el directorio mostrará tu alias, club y canal. <a className="link" href="/privacidad">Privacidad ↗</a></small>
          <button className="cta">Enviar canal a revisión</button>
            </form>
          )}
        </section>
      <CreatorDirectory/></Container>
    </Shell>
  );
}
