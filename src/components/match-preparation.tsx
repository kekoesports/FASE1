import { eq, inArray } from "drizzle-orm";
import { getDb } from "@/db";
import { matches, tournaments, players, registrationRoster } from "@/db/schema";
import { requireUser, back } from "@/lib/guard";
import {
  prepareMatch,
  matchDays,
  editionPool,
  vetoSteps,
  validPrep,
} from "@/lib/room-prep";
import { DomainError } from "@/lib/competition";
async function update(f: FormData) {
  "use server";
  const u = await requireUser(),
    id = Number(f.get("id")),
    path = "/cuenta/partidos/" + id;
  if (!u.player) back(path, "error", "Necesitas una ficha de jugador.");
  try {
    await prepareMatch(getDb(), u.player.id, {
      id,
      reg: Number(f.get("reg")),
      op: String(f.get("op")),
      version: Number(f.get("version")),
      values: f.getAll("choice").map(String),
    });
  } catch (e) {
    if (e instanceof DomainError) back(path, "error", e.message);
    throw e;
  }
  back(path, "ok", "Decisión guardada.");
}
export async function MatchPreparation({
  id,
  own,
  game,
  canEdit,
}: {
  id: number;
  own: number | null;
  game: string;
  canEdit: boolean;
}) {
  const db = getDb();
  const [m] = await db.select().from(matches).where(eq(matches.id, id));
  if (!m?.regAId || !m.regBId) return null;
  const [t] = await db
    .select()
    .from(tournaments)
    .where(eq(tournaments.id, m.tournamentId));
  const roster = await db
    .select({
      reg: registrationRoster.registrationId,
      id: players.id,
      nick: players.nick,
      role: registrationRoster.role,
    })
    .from(registrationRoster)
    .innerJoin(players, eq(players.id, registrationRoster.playerId))
    .where(inArray(registrationRoster.registrationId, [m.regAId, m.regBId]))
    .orderBy(players.nick);
  const prep = validPrep(m),
    edit = canEdit && own && m.status === "scheduled",
    veto = prep?.veto ?? [],
    pool = prep?.pool ?? editionPool,
    remaining = pool.filter((map) => !veto.some((v) => v.map === map)),
    days = matchDays(t.startsAt, m.round);
  const stamp = (d: number) =>
    new Intl.DateTimeFormat("es-ES", {
      timeZone: t.timezone,
      weekday: "short",
      day: "numeric",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
    }).format(d);
  const fields = (op: string) => (
    <>
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="reg" value={own ?? 0} />
      <input type="hidden" name="version" value={m.version} />
      <input type="hidden" name="op" value={op} />
    </>
  );
  if (m.status === "official" && !prep) return null;
  return (
    <section className="hub-panel prep">
      <h2>Preparación del partido</h2>
      {t.format !== "single" && (
        <details open>
          <summary>Acuerdo de horario</summary>
          <p>
            {prep?.agreed ? "Hora acordada" : "Hora por defecto"} ·{" "}
            {m.scheduledAt && stamp(+m.scheduledAt)} ({t.timezone})
          </p>
          <p>
            La semana anterior, ambas capitanías marcan su disponibilidad. La
            primera coincidencia confirma la fecha. Al vencer el plazo se
            conserva la hora por defecto.
          </p>
          {[m.regAId, m.regBId].map((r, i) => (
            <p key={r}>
              {i ? "Visitante" : "Local"} ·{" "}
              {prep?.offers?.[r]?.map(stamp).join(" / ") || "Pendiente"}
            </p>
          ))}
          {edit &&
            !prep?.agreed &&
            Date.now() >= days[6] - 7 * 86400000 &&
            Date.now() < days[6] && (
              <form action={update}>
                {fields("days")}
                {days
                  .filter((d) => d > Date.now())
                  .map((d) => (
                    <label key={d}>
                      <input
                        type="checkbox"
                        name="choice"
                        value={d}
                        defaultChecked={prep?.offers?.[own]?.includes(d)}
                      />{" "}
                      {stamp(d)}
                    </label>
                  ))}
                <button className="cta">Proponer fechas</button>
              </form>
            )}
        </details>
      )}
      <details open>
        <summary>Alineaciones · cinco titulares</summary>
        {[m.regAId, m.regBId].map((r, i) => (
          <p key={r}>
            {i ? "Visitante" : "Local"} ·{" "}
            {prep?.lineups?.[r]
              ? roster
                  .filter((p) => p.reg === r && prep.lineups![r].includes(p.id))
                  .map((p) => p.nick)
                  .join(", ")
              : "Sin confirmar"}
          </p>
        ))}
        {edit && (
          <form action={update}>
            {fields("lineup")}
            {roster
              .filter((p) => p.reg === own)
              .map((p) => (
                <label key={p.id}>
                  <input
                    type="checkbox"
                    name="choice"
                    value={p.id}
                    defaultChecked={
                      prep?.lineups?.[own]?.includes(p.id) ??
                      p.role === "starter"
                    }
                  />{" "}
                  {p.nick}
                </label>
              ))}
            <button className="cta">Confirmar cinco</button>
          </form>
        )}
      </details>
      {game === "counter-strike-2" && (
        <details open>
          <summary>Veto de mapas · BO{m.bestOf}</summary>
          <p>
            Empieza el local. Las capitanías alternan descartes y elecciones
            hasta dejar el decisivo.
          </p>
          <ol>
            {veto.map((v) => (
              <li key={v.map}>
                {v.reg === m.regAId ? "Local" : "Visitante"} ·{" "}
                {v.action === "ban" ? "Descarta" : "Elige"} {v.map}
              </li>
            ))}
          </ol>
          {remaining.length === 1 ? (
            <strong>Decisivo · {remaining[0]}</strong>
          ) : (
            <p>
              Turno {veto.length % 2 === 0 ? "local" : "visitante"} ·{" "}
              {vetoSteps(m.bestOf)[veto.length] === "ban"
                ? "descartar"
                : "elegir"}
            </p>
          )}
          {edit &&
            remaining.length > 1 &&
            own === (veto.length % 2 === 0 ? m.regAId : m.regBId) && (
              <form action={update}>
                {fields("veto")}
                {remaining.map((map) => (
                  <button
                    className="cta secondary"
                    key={map}
                    name="choice"
                    value={map}
                  >
                    {map}
                  </button>
                ))}
              </form>
            )}
        </details>
      )}
    </section>
  );
}
