import {PrizeEditor} from "@/components/prize-editor";
import {PrizeFields} from "@/components/edition-prizes";
import { FormatGuide } from "@/components/format-guide";
import { AdminPreview } from "@/components/admin-preview";
import Link from "next/link";
import { asc, desc, eq, isNull } from "drizzle-orm";
import { getDb } from "@/db";
import { games, seasons, tournaments, registrations } from "@/db/schema";
import { requirePermission } from "@/lib/guard";
import { Flash } from "@/components/flash";
import { StatusPill } from "@/components/ui";
import { newTournament, phase, editSchedule } from "./actions";
export default async function Torneos({
  searchParams,
}: {
  searchParams: Promise<{ ok?: string; error?: string }>;
}) {
  const u = await requirePermission("tournaments.edit");
  const db = getDb(),
    sp = await searchParams;
  const [gs, ss, ts, regs] = await Promise.all([
    db
      .select()
      .from(games)
      .where(eq(games.visible, true))
      .orderBy(asc(games.sort)),
    db.select().from(seasons).where(isNull(seasons.closedAt)),
    db.select().from(tournaments).orderBy(desc(tournaments.id)),
    db.select().from(registrations),
  ]);
  return (
    <>
      <h1 className="display-title">Organizar torneos</h1>
      <Flash {...sp} />
      <FormatGuide />
      <div className="op-grid">
        {ts.map((t) => {
          const entries = regs.filter(
            (r) => r.tournamentId === t.id && r.status !== "withdrawn",
          );
          return (
            <article className="op-card" key={t.id}>
              <StatusPill status={t.status} />
              <h2>{t.name}</h2>
              <p>
                {entries.length} inscritos ·{" "}
                {entries.filter((r) => r.status === "checked_in").length}{" "}
                confirmados · BO{t.bestOf}
              </p>
              <Link
                className="link"
                href={
                  "/" +
                  gs.find((g) => g.id === t.gameId)?.slug +
                  "/torneos/" +
                  t.slug
                }
              >
                Ver ficha pública ↗
              </Link>
              {t.status==="registration"&&!entries.length&&<PrizeEditor id={t.id} prizes={t.prizes}/>}
              {t.status === "registration" && !entries.length && (
                <details>
                  <summary>Editar fechas y plazas</summary>
                  <form className="op-form" action={editSchedule}>
                    <input type="hidden" name="id" value={t.id} />
                    <label>
                      Plazas disponibles
                      <input
                        type="number"
                        name="slots"
                        min={2}
                        max={128}
                        defaultValue={t.slots}
                      />
                    </label>
                    {(
                      [
                        [
                          "close",
                          "Cierre de inscripción",
                          t.registrationClosesAt,
                        ],
                        ["checkin", "Cierre de check-in", t.checkinClosesAt],
                        ["start", "Inicio", t.startsAt],
                      ] as const
                    ).map(([key, label, date]) => (
                      <label key={key}>
                        {label} (UTC)
                        <input
                          type="datetime-local"
                          name={key}
                          defaultValue={date.toISOString().slice(0, 16)}
                          required
                        />
                      </label>
                    ))}
                    <AdminPreview kind="event" name={t.name} bestOf={t.bestOf} zone={t.timezone} game={gs.find(g => g.id === t.gameId)?.name}/>
                    <button className="cta">Guardar calendario</button>
                  </form>
                </details>
              )}
              {["registration", "checkin"].includes(t.status) && (
                <form action={phase}>
                  <input type="hidden" name="id" value={t.id} />
                  <button
                    className="cta"
                    name="step"
                    value={t.status === "registration" ? "freeze" : "bracket"}
                  >
                    {t.status === "registration"
                      ? "Cerrar inscripción y abrir check-in"
                      : "Cerrar check-in y publicar cuadro"}
                  </button>
                </form>
              )}
              {t.status === "checkin" && (
                <small>
                  Al publicar, los equipos sin confirmar quedan como ausentes.
                </small>
              )}
              {t.status === "live" && (
                <Link className="cta" href="/admin/partidos">
                  Dirigir partidos →
                </Link>
              )}
              {t.status === "finished" && (
                <Link className="cta" href="/admin/clasificacion">
                  Publicar clasificación →
                </Link>
              )}
            </article>
          );
        })}
      </div>
      {u.role === "admin" && (
        <form className="op-form" action={newTournament}>
          <h2>Nuevo torneo</h2>
          <label>
            Nombre del torneo
            <input name="name" required maxLength={100} />
          </label>
          <label>
            Juego
            <select name="gameId">
              {gs.map((g) => (
                <option value={g.id} key={g.id}>
                  {g.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            Temporada
            <select name="seasonId">
              <option value="">Crear temporada</option>
              {ss.map((s) => (
                <option key={s.id} value={s.id}>
                  {gs.find((g) => g.id === s.gameId)?.short} · {s.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            Nombre de la nueva temporada
            <input name="seasonName" />
          </label>
          <label>
            Plazas
            <input
              type="number"
              name="slots"
              min={2}
              max={128}
              defaultValue={8}
              required
            />
          </label>
          <label>Formato<select name="format"><option value="single">Eliminación directa</option><option value="gsl">GSL semanal · 4 clubes + final</option><option value="groups">Grupo de liga semanal · 4 clubes + final</option></select></label><label><input type="checkbox" name="confirmFive" defaultChecked/> Exigir alineación antes del inicio</label>
          <label>
            Serie
            <select name="bestOf" defaultValue="3">
              {[1, 3, 5].map((n) => (
                <option key={n} value={n}>
                  Al mejor de {n}
                </option>
              ))}
            </select>
          </label>
          <label>
            Cierre de inscripción (UTC)
            <input type="datetime-local" name="close" required />
          </label>
          <label>
            Cierre de check-in (UTC)
            <input type="datetime-local" name="checkin" required />
          </label>
          <label>
            Inicio del torneo (UTC)
            <input type="datetime-local" name="start" required />
          </label>
          <label>
            Zona del torneo
            <input name="zone" defaultValue="Europe/Madrid" required />
          </label>
          <label className="full">
            Reglamento de esta edición
            <textarea name="rules" required maxLength={10000} />
          </label>
          <PrizeFields/>
          <AdminPreview kind="event" />
          <button className="cta">Crear y abrir inscripción</button>
        </form>
      )}
    </>
  );
}
