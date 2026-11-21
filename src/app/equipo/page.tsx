import { applyClub } from "@/app/comunidad/actions";
import Link from "next/link";
import { and, eq, gt, isNull } from "drizzle-orm";
import { getDb } from "@/db";
import {
  clubs,
  clubMembers,
  games,
  invites,
  registrations,
  tournaments,
} from "@/db/schema";
import { Shell } from "@/components/shell";
import { Container } from "@/components/ui";
import { Flash } from "@/components/flash";
import { requireUser } from "@/lib/guard";
import { attendance, invite, join, newClub } from "./actions";
export default async function Equipo({
  searchParams,
}: {
  searchParams: Promise<{ ok?: string; error?: string }>;
}) {
  const u = await requireUser("/equipo"),
    db = getDb();
  const gs = await db.select().from(games).where(eq(games.visible, true));
  const memberships = u.player
    ? await db
        .select({ m: clubMembers, c: clubs, g: games })
        .from(clubMembers)
        .innerJoin(clubs, eq(clubs.id, clubMembers.clubId))
        .innerJoin(games, eq(games.id, clubMembers.gameId))
        .where(
          and(
            eq(clubMembers.playerId, u.player.id),
            isNull(clubMembers.leftAt),
          ),
        )
    : [];
  return (
    <Shell>
      <Container className="py-12 space-y-6">
        <Link href="/cuenta" className="link">
          ← Mi cuenta y partidos
        </Link>
        <h1 className="display-title">Mi equipo</h1>
        <Flash {...await searchParams} />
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
            return (
              <article className="op-card" key={m.id}>
                <small>{g.name}</small>
                <h2>{c.name}</h2>
                <Link className="link" href={"/" + g.slug + "/torneos"}>
                  Buscar torneo ↗
                </Link>
                <p>Admisión FASE1 · <strong>{{new:"Sin solicitar",pending:"En revisión",approved:"Club admitido",rejected:"Solicitud rechazada"}[c.admission]}</strong>{c.partner && " · Club partner"}</p>
                {m.role==="captain" && ["new","rejected"].includes(c.admission) && <form action={applyClub} className="op-form"><input type="hidden" name="club" value={c.id}/><label>Presentación del equipo<textarea name="proposal" minLength={15} maxLength={1200} required placeholder="Plantilla, experiencia y circuitos en los que queréis competir."/></label><button className="cta">Solicitar admisión</button></form>}
                {m.role === "captain" && (
                  <>
                    <form action={invite}>
                      <input type="hidden" name="club" value={c.id} />
                      <input type="hidden" name="game" value={g.id} />
                      <button className="cta secondary">
                        Generar código de invitación
                      </button>
                    </form>
                    {codes.map((i) => (
                      <p key={i.token}>
                        Código (7 días){" "}
                        <code className="break-all">{i.token}</code>
                      </p>
                    ))}
                  </>
                )}
                {entries.map(({ r, t }) => (
                  <form className="op-row" key={r.id} action={attendance}>
                    <strong>{t.name}</strong>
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
                        }[r.status]
                      }
                    </span>
                    <input type="hidden" name="registration" value={r.id} />
                    {m.role === "captain" &&
                      r.status === "registered" &&
                      t.status === "checkin" && (
                        <button className="cta" name="step" value="checkin">
                          Confirmar asistencia
                        </button>
                      )}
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
            <form className="op-form" action={newClub}>
              <h2>Crear club</h2>
              <label>
                Nombre del club
                <input name="name" required />
              </label>
              <label>
                Siglas
                <input name="tag" required minLength={2} maxLength={5} />
              </label>
              <label>
                Juego
                <select name="game">
                  {gs.map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.name}
                    </option>
                  ))}
                </select>
              </label>
              <button className="cta">Crear club</button>
            </form>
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
