import { TeamSheet } from "./team-sheet";
import { registrations, clubs, gameLinks, serverRooms } from "@/db/schema";
import { RoomMonitor } from "./room-monitor";
import { isCreatorDemo } from "@/lib/creator-demo";
import { reserveHost, hostEnabled, mapCode } from "@/lib/cs2-host";
import { vetoOrder } from "@/lib/room-prep";
import { and, eq, inArray } from "drizzle-orm";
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
    if (isCreatorDemo())
      await getDb().transaction((tx) =>
        reserveHost(tx, id, "192.0.2.10:27015", true),
      );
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
  teamA,
  teamB,
}: {
  id: number;
  own: number | null;
  game: string;
  canEdit: boolean;
  teamA: string;
  teamB: string;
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
      portrait: players.portrait,
      consent: players.avatarConsent,
      minor: players.isMinor,
    })
    .from(registrationRoster)
    .innerJoin(players, eq(players.id, registrationRoster.playerId))
    .where(inArray(registrationRoster.registrationId, [m.regAId, m.regBId]))
    .orderBy(players.nick);
  const sides = await db
    .select({ reg: registrations.id, slug: clubs.slug, tag: clubs.tag })
    .from(registrations)
    .innerJoin(clubs, eq(clubs.id, registrations.clubId))
    .where(inArray(registrations.id, [m.regAId, m.regBId]));
  const [server] = await db
    .select()
    .from(serverRooms)
    .where(eq(serverRooms.matchId, id));
  const prep = validPrep(m),
    edit = canEdit && own && !server && m.status === "scheduled",
    veto = prep?.veto ?? [],
    pool = prep?.pool ?? editionPool,
    remaining = pool.filter((map) => !veto.some((v) => v.map === map)),
    nextTeam = veto.length % 2 === 0 ? teamA : teamB,
    turn = veto.length % 2 === 0 ? m.regAId : m.regBId,
    action = vetoSteps(m.bestOf)[veto.length],
    order = vetoOrder(m),
    days = matchDays(t.startsAt, m.round);
  const steamLinks =
    game === "counter-strike-2" && !server && roster.length
      ? await db
          .select({ id: gameLinks.playerId })
          .from(gameLinks)
          .where(
            and(
              eq(gameLinks.provider, "steam"),
              inArray(
                gameLinks.playerId,
                roster.map((p) => p.id),
              ),
            ),
          )
      : [];
  const linked = new Set(steamLinks.map((p) => p.id));
  const missingSteam = roster.filter(
    (p) =>
      !linked.has(p.id) &&
      (prep?.lineups?.[p.reg]?.includes(p.id) ?? p.role === "starter"),
  );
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
      {game === "counter-strike-2" && (
        <section className="veto-board" aria-label="Veto de mapas">
          <div className="veto-intro">
            <div>
              <p className="overline">Sala de competición · BO{m.bestOf}</p>
              <h2>{order.length ? "Mapas de la serie" : "Veto de mapas"}</h2>
              <p>
                Empieza {teamA}, que ocupa la posición superior o izquierda del
                cuadro.
              </p>
            </div>
            <strong role="status">
              {order.length
                ? "Veto cerrado"
                : (own === turn ? "Tu turno · " : "Turno de ") +
                  nextTeam +
                  " · " +
                  (action === "pick" ? "elige" : "descarta")}
            </strong>
          </div>
          <form className="map-grid" action={update}>
            {fields("veto")}
            {pool.map((name) => {
              const v = veto.find((v) => v.map === name),
                decider = order.at(-1)?.name === name;
              return (
                <button
                  name="choice"
                  value={name}
                  key={name}
                  disabled={!edit || own !== turn || !!v || !!order.length}
                  data-kind={v?.action ?? (decider ? "decider" : "available")}
                  aria-label={name}
                >
                  <img
                    alt=""
                    src={"/mapas/" + mapCode(name).slice(3) + ".webp"}
                  />
                  <strong>{name}</strong>
                  <small>
                    {v
                      ? (v.action === "ban" ? "Vetado" : "Elegido") +
                        " · " +
                        (v.reg === m.regAId ? teamA : teamB)
                      : decider
                        ? "Decisivo"
                        : edit && own === turn
                          ? action === "pick"
                            ? "Elegir"
                            : "Descartar"
                          : "Disponible"}
                  </small>
                </button>
              );
            })}
          </form>
          {order.length > 0 && (
            <p>
              Orden de juego · {order.map((x) => x.name).join(" → ")} · Decisivo
              · {order.at(-1)?.name}
            </p>
          )}
          {isCreatorDemo() && t.slug === "gsl-semanal" && order.length > 0 && (
            <a
              className="link"
              href="/counter-strike-2/torneos/arena-de-vetos?vista=cuadro#cuadro"
            >
              Probar un veto nuevo desde el cuadro de Arena de Vetos ↗
            </a>
          )}
          <section className="server-status">
            <div>
              <p className="overline">
                {server?.demo ? "Servidor simulado de la demo" : "Servidor CS2"}
              </p>
              <h3>
                {server && server.state !== "loading"
                  ? server.address
                  : !order.length
                    ? "Pendiente de los vetos"
                    : server
                      ? "Cargando la serie"
                      : !hostEnabled() && !isCreatorDemo()
                        ? "Servidor pendiente de asignación"
                        : "Esperando la alineación y la hora de juego"}
              </h3>
              {server?.state === "joining" && (
                <RoomMonitor deadline={server.deadline.toISOString()} />
              )}{" "}
              {server && (
                <p>
                  {{
                    ready: "Diez titulares presentes · en juego",
                    joining: "Ventana de acceso",
                    review: "Asistencia pendiente de arbitraje",
                    forfeit_a: "Incomparecencia local",
                    forfeit_b: "Incomparecencia visitante",
                    loading: "Cargando la configuración",
                  }[server.state] ?? server.state}
                </p>
              )}
              {server?.activeMap && (
                <p>
                  Mapa actual ·{" "}
                  {pool.find((n) => mapCode(n) === server.activeMap) ??
                    server.activeMap}
                </p>
              )}
              {server && server.state === "ready" && <RoomMonitor />}
              {server?.demo && (
                <small>
                  Dirección de documentación. La demo no aloja una partida de
                  CS2.
                </small>
              )}
            </div>
            {server && (
              <div>
                <strong>{server.online.length}/10 titulares</strong>
                <p>
                  {teamA} ·{" "}
                  {server.teamA.filter((x) => server.online.includes(x)).length}
                  /5
                </p>
                <p>
                  {teamB} ·{" "}
                  {server.teamB.filter((x) => server.online.includes(x)).length}
                  /5
                </p>
                {[m.regAId, m.regBId].map((reg, side) => (
                  <details key={reg}>
                    <summary>
                      {side ? teamB : teamA} · Presencia de titulares
                    </summary>
                    {prep?.lineups?.[reg]?.map((pid, i) => (
                      <p key={pid}>
                        {roster.find((x) => x.id === pid)?.nick} ·{" "}
                        {server.online.includes(
                          (side ? server.teamB : server.teamA)[i],
                        )
                          ? "Dentro"
                          : "Sin conexión registrada"}
                      </p>
                    ))}
                  </details>
                ))}
                {server.observed && (
                  <small>Última lectura · {stamp(+server.observed)}</small>
                )}
              </div>
            )}
          </section>
          {m.status === "scheduled" && server?.state !== "joining" && (
            <RoomMonitor />
          )}
        </section>
      )}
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
          <form action={update} className="match-week">
            {fields("days")}
            <div className="week-days">
              {days.map((d) => {
                const canVote =
                  !!edit &&
                  !prep?.agreed &&
                  Date.now() >= days[6] - 7 * 86400000 &&
                  d > Date.now();
                const votes = sides
                  .filter((side) => prep?.offers?.[side.reg]?.includes(d))
                  .map((side) => side.tag);
                const date = (options: Intl.DateTimeFormatOptions) =>
                  new Intl.DateTimeFormat("es-ES", {
                    timeZone: t.timezone,
                    ...options,
                  }).format(d);
                return (
                  <label key={d} data-agreed={prep?.agreed === d}>
                    {canVote && (
                      <input
                        type="checkbox"
                        name="choice"
                        value={d}
                        aria-label={stamp(d)}
                        defaultChecked={
                          !!own && prep?.offers?.[own]?.includes(d)
                        }
                      />
                    )}
                    <small>{date({ weekday: "short" })}</small>
                    <b>{date({ day: "numeric" })}</b>
                    <span>
                      {date({ month: "short" })} ·{" "}
                      {date({ hour: "2-digit", minute: "2-digit" })}
                    </span>
                    <em>
                      {prep?.agreed === d
                        ? "Acordado"
                        : votes.join(" + ") ||
                          (d <= Date.now() ? "Cerrado" : "Sin votos")}
                    </em>
                  </label>
                );
              })}
            </div>
            {edit &&
              !prep?.agreed &&
              Date.now() >= days[6] - 7 * 86400000 &&
              Date.now() < days[6] && (
                <button className="cta">Proponer fechas</button>
              )}
          </form>
        </details>
      )}
      <details open>
        <summary>Alineaciones · cinco titulares</summary>
        {game === "counter-strike-2" && !server && (
          <section className="steam-check">
            <strong>Acceso al servidor · Steam</strong>
            {missingSteam.length ? (
              <>
                <p>
                  Falta vincular Steam para{" "}
                  {missingSteam.map((p) => p.nick).join(", ")}.
                </p>
                <a className="link" href="/cuenta/conexiones">
                  Vincular mi cuenta de Steam ↗
                </a>
              </>
            ) : (
              <p>
                {roster.length
                  ? "Todos los titulares indicados tienen Steam vinculado."
                  : "La convocatoria está pendiente."}
              </p>
            )}
            {isCreatorDemo() && (
              <small>La demo local utiliza identidades de ensayo.</small>
            )}
          </section>
        )}
        {game === "counter-strike-2" && (
          <div className="lineup-versus">
            <span>Quintetos</span>
            <strong>5 vs 5</strong>
          </div>
        )}
        <div className="match-sides">
          {[m.regAId, m.regBId].map((reg, i) => {
            const club = sides.find((s) => s.reg === reg)!;
            const members = roster
              .filter((p) => p.reg === reg)
              .map((p) => ({
                id: p.id,
                nick: p.nick,
                portrait: p.consent && !p.minor ? p.portrait : null,
                selected:
                  prep?.lineups?.[reg]?.includes(p.id) ?? p.role === "starter",
              }))
              .sort((a, b) => Number(b.selected) - Number(a.selected));
            return (
              <TeamSheet
                key={
                  reg +
                  ":" +
                  members
                    .filter((p) => p.selected)
                    .map((p) => p.id)
                    .join(",")
                }
                {...club}
                tacticalAvatar={
                  game === "counter-strike-2"
                    ? "/avatares/tactico-" +
                      (i ? "visitante" : "local") +
                      ".webp"
                    : undefined
                }
                name={i ? teamB : teamA}
                members={members}
                confirmed={!!prep?.lineups?.[reg]}
                editable={!!edit && own === reg}
                update={update}
              >
                {edit && own === reg && fields("lineup")}
              </TeamSheet>
            );
          })}
        </div>
      </details>
    </section>
  );
}
