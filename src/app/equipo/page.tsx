import "./invitaciones.css";
import { can } from "@/lib/permissions";
import { isCreatorDemo } from "@/lib/creator-demo";
import {SquadBuilder} from "./crear-plantilla";
import {RoomMonitor} from "@/components/room-monitor";
import {OpeningEditor} from "@/components/openings";
import {ClubEditor} from "@/components/club-showcase";
import { ShareClubInvite } from "@/components/share-club-invite";
import { applyClub } from "@/app/comunidad/actions";
import Link from "next/link";
import { and, eq, gt, isNull } from "drizzle-orm";
import { getDb } from "@/db";
import {
  clubs,
  clubMembers,
  players,
  clubApplicants,
  games,
  invites,
  registrations,
  tournaments,registrationRoster,
} from "@/db/schema";
import { Shell } from "@/components/shell";
import { Container } from "@/components/ui";
import { Flash } from "@/components/flash";
import { requireUser } from "@/lib/guard";
import { attendance, invite, join, manageMember } from "./actions";
export default async function Equipo({
  searchParams,
}: {
  searchParams: Promise<{ ok?: string; error?: string }>;
}) {
  const u = await requireUser("/equipo"),
    db = getDb();

  const [application] = await db
        .select({ c: clubs })
        .from(clubApplicants)
        .innerJoin(clubs, eq(clubs.id, clubApplicants.clubId))
        .where(eq(clubApplicants.userId, u.id));
  const memberships = u.player
    ? await db
        .select({ m: clubMembers, c: clubs, g: games })
        .from(clubMembers)
        .innerJoin(clubs, eq(clubs.id, clubMembers.clubId))
        .innerJoin(games, eq(games.id, clubMembers.gameId))
        .where(
          and(
            eq(clubMembers.playerId, u.player.id), eq(clubs.admission,"approved"),
            isNull(clubMembers.leftAt),
          ),
        )
    : [];
  return (
    <Shell>
      {memberships.length>0 && <RoomMonitor intervalMs={30000}/>}
      <Container className="py-12 space-y-6">
        <Link href="/cuenta" className="link">
          ← Mi cuenta y partidos
        </Link>
        <h1 className="display-title">Mi equipo</h1>
        <Flash {...await searchParams} />
        {!memberships.length && (!application || application.c.admission === "approved") && (
          <section className="op-card" aria-labelledby="sin-plantilla">
            <h2 id="sin-plantilla">{can(u.role,"panel.access") ? "Cuenta de organización" : "Aún no tienes una plantilla activa"}</h2>
            <p>{can(u.role,"panel.access")
              ? "Esta cuenta gestiona la competición. Para ver las invitaciones e inscripciones de un equipo, entra con su capitanía."
              : u.player ? "Si tu club ya te ha invitado, introduce el código en «Unirme a un equipo»."
              : "Para incorporarte a una plantilla, abre el enlace de invitación que te envíe su capitanía."}</p>
            <div className="arena-actions">
              {can(u.role,"panel.access") && <Link className="cta" href="/admin">Abrir panel de organización</Link>}
              <Link className="link" href="/clubes">Ver clubes</Link>
              {isCreatorDemo() && can(u.role,"panel.access") && <Link className="link" href="/entrar?perfil=brisaCapitan&next=%2Fequipo">Demo · Entrar como capitana de Brisa Esports</Link>}
            </div>
          </section>
        )}
        {application && application.c.admission!=="approved" && (
          <article className="op-card">
            <h2>{application.c.name}</h2>
            <p>
              Solicitud de acceso ·{" "}
              <strong>
                {application.c.admission === "rejected"
                  ? "Solicitud rechazada"
                  : application.c.admission==="revoked" ? "Acceso retirado" : "En revisión"}
              </strong>
            </p>
            {application.c.admission === "rejected" ? (
              <form action={applyClub} className="op-form">
                <input type="hidden" name="club" value={application.c.id} />
                <label>
                  Presentación del equipo
                  <textarea
                    name="proposal"
                    minLength={15}
                    maxLength={1200}
                    required
                  />
                </label>
                <button className="cta">Volver a solicitar admisión</button>
              </form>
            ) : application.c.admission==="revoked" ? <p>Contacta con organización para revisar el acceso.</p> : (
              <p>
                Al aprobarse el club se habilitarán la capitanía y las
                invitaciones.
              </p>
            )}
          </article>
        )}
        {await Promise.all(
          memberships.map(async ({ m, c, g }) => {
            const entries = await db
              .select({ r: registrations, t: tournaments })
              .from(registrations)
              .innerJoin(
                tournaments,
                eq(tournaments.id, registrations.tournamentId),
              )
              .where(
                and(
                  eq(registrations.clubId, c.id),
                  eq(tournaments.gameId, g.id),
                ),
              );
            const frozen = await db.select({reg:registrationRoster.registrationId,nick:players.nick}).from(registrationRoster).innerJoin(players,eq(players.id,registrationRoster.playerId)).innerJoin(registrations,eq(registrations.id,registrationRoster.registrationId)).innerJoin(tournaments,eq(tournaments.id,registrations.tournamentId)).where(and(eq(registrations.clubId,c.id),eq(tournaments.gameId,g.id),eq(registrationRoster.role,"starter"))).orderBy(players.nick);
            const codes =
              m.role === "captain"
                ? await db
                    .select()
                    .from(invites)
                    .where(
                      and(
                        eq(invites.clubId, c.id),
                        eq(invites.gameId, g.id),
                        gt(invites.expiresAt, new Date()),
                      ),
                    )
                : [];
            const roster =
              m.role === "captain"
                ? await db
                    .select({ m: clubMembers, nick: players.nick })
                    .from(clubMembers)
                    .innerJoin(players, eq(players.id, clubMembers.playerId))
                    .where(
                      and(
                        eq(clubMembers.clubId, c.id),
                        eq(clubMembers.gameId, g.id),
                        isNull(clubMembers.leftAt),
                      ),
                    )
                : [];
            return (
              <article className="op-card club-operation" key={m.id} data-game={g.slug}>
                <small>{g.name}</small>
                <h2>{c.name}</h2>
                {m.role==="captain" && memberships.find(row=>row.c.id===c.id && row.m.role==="captain")?.m.id===m.id && <SquadBuilder club={c.id}/>}
                <p>{m.role==="captain"?"Tu función · Capitanía":"Tu función · Jugador"}</p>
                <Link className="link" href={"/" + g.slug + "/torneos"}>
                  Buscar torneo ↗
                </Link>
                <p>
                  Admisión FASE1 ·{" "}
                  <strong>
                    {
                      {
                        new: "Sin solicitar",
                        pending: "En revisión",
                        revoked: "Acceso retirado",
                        approved: "Club admitido",
                        rejected: "Solicitud rechazada",
                      }[c.admission]
                    }
                  </strong>
                  {c.partner && " · Club partner"}
                </p>
                {m.role === "captain" && c.admission === "approved" && (
                  <section className="team-invitations"><h3>Invitar a la plantilla de {g.name}</h3><p>Genera un enlace y un código para el correo del jugador. Se pueden usar una sola vez y caducan en siete días.</p>
                    <form action={invite}>
                      <input type="hidden" name="club" value={c.id} />
                      <input type="hidden" name="game" value={g.id} />
                      <label>
                        Correo del jugador{" "}
                        <input name="email" type="email" required />
                      </label>
                      <button className="cta">
                        Generar invitación
                      </button>
                    </form>
                    {codes.map((i) => (
                      <div className="op-card" key={i.token}>
                        <strong>
                          {i.email ?? "Código anterior para cuentas existentes"}
                        </strong>{" "}
                        · Caduca el {i.expiresAt.toLocaleDateString("es-ES")}
                        <p>
                          <code className="break-all">{i.token}</code>
                        </p>
                        <ShareClubInvite
                          token={i.token}
                          email={i.email}
                          club={c.name}
                        />
                        <form action={manageMember}>
                          <input type="hidden" name="club" value={c.id} />
                          <input type="hidden" name="game" value={g.id} />
                          <input type="hidden" name="token" value={i.token} />
                          <button className="link">Revocar invitación</button>
                        </form>
                      </div>
                    ))}
                  </section>
                )}
                {m.role==="captain"&&<><OpeningEditor club={c.id}/><ClubEditor club={c}/></>}
                {m.role === "captain" &&
                  ["new", "rejected"].includes(c.admission) && (
                    <form action={applyClub} className="op-form">
                      <input type="hidden" name="club" value={c.id} />
                      <label>
                        Presentación del equipo
                        <textarea
                          name="proposal"
                          minLength={15}
                          maxLength={1200}
                          required
                          placeholder="Plantilla, experiencia y circuitos en los que queréis competir."
                        />
                      </label>
                      <button className="cta">Solicitar admisión</button>
                    </form>
                  )}
                {roster.length > 0 && (
                  <details className="op-card">
                    <summary>Gestionar plantilla ({roster.length})</summary>
                      <p>Para cambiar de capitán, <Link className="link" href="/contacto?tipo=capitania">solicita el relevo a organización</Link>.</p>
                    {roster.map((v) => (
                      <div className="op-row" key={v.m.id}>
                        <strong>{v.nick}</strong>
                        {v.m.role === "captain" ? (
                          "Capitán"
                        ) : (
                          <form action={manageMember}>
                            <input type="hidden" name="club" value={c.id} />
                            <input type="hidden" name="game" value={g.id} />
                            <input type="hidden" name="member" value={v.m.id} />
                            <button className="link">
                              Dar de baja del equipo
                            </button>
                          </form>
                        )}
                      </div>
                    ))}
                  </details>
                )}
                {entries.map(({ r, t }) => (
                  <form className="op-row checkin-entry" id={"inscripcion-"+r.id} key={r.id} action={attendance}>
                    <Link className="link" href={"/"+g.slug+"/torneos/"+t.slug+"#check-in"}>{t.name} ↗</Link>
                    {m.role === "captain" && t.status === "registration" && (
                      <Link className="link" href={"/cuenta/inscribir/" + t.id}>
                        Editar inscripción
                      </Link>
                    )}
                    <span>
                      {
                        {
                          registered: "Inscrito",
                          checked_in: "Asistencia confirmada",
                          withdrawn: "Retirado",
                          no_show: "Ausente",
  early_closed: "Sin check-in (cierre anticipado)",
                        }[r.status]
                      }
                    </span>
                    {r.rosterFrozenAt&&<div className="checkin-roster"><small>Quinteto confirmado en la convocatoria</small><p>{frozen.filter(p=>p.reg===r.id).map(p=>p.nick).join(" · ")}</p></div>}
                    {t.status==="checkin"&&<p>Cierre del check-in · {t.checkinClosesAt.toLocaleString("es-ES",{timeZone:t.timezone})} ({t.timezone}). Confirma la capitanía.</p>}
                    {r.checkedInAt&&<small>Confirmado el {r.checkedInAt.toLocaleString("es-ES",{timeZone:t.timezone})} ({t.timezone})</small>}
                    <input type="hidden" name="registration" value={r.id} />
                    {t.status === "checkin" && <Link className="cta" href={"/"+g.slug+"/torneos/"+t.slug+"#check-in"}>Ir al check-in del torneo ↗</Link>}
                    {m.role === "captain" &&
                      r.status !== "withdrawn" &&
                      ["registration", "checkin"].includes(t.status) && (
                        <button className="link" name="step" value="withdraw">
                          Retirar equipo
                        </button>
                      )}
                  </form>
                ))}
              </article>
            );
          }),
        )}
        {u.player && (
          <div className="op-grid">
            <form className="op-form" action={join}>
              <h2>Unirme a un equipo</h2>
              <label>
                Código del capitán
                <input name="token" required />
              </label>
              <button className="cta">Aceptar invitación</button>
            </form>
          </div>
        )}
      </Container>
    </Shell>
  );
}
