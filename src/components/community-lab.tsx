import Link from "next/link";
import { and, eq, desc, gt } from "drizzle-orm";
import { getDb } from "@/db";
import { communityBriefs, games } from "@/db/schema";
import { currentUser } from "@/lib/auth";
import { activate, propose } from "@/app/creadores/retos/actions";
export const briefStates: Record<string, string> = {
  open: "Publicado",
  pending: "Pendiente",
  review: "En revisión",
  closed: "Cerrado",
  dismissed: "Solicitud cerrada",
};
export async function CommunityLab({
  verified,
  channel,
}: {
  verified: boolean;
  channel?: string;
}) {
  const u = await currentUser(),
    db = getDb(),
    [gs, events, own] = await Promise.all([
      db.select().from(games).where(eq(games.visible, true)),
      db
        .select({ b: communityBriefs, g: games.name })
        .from(communityBriefs)
        .innerJoin(games, eq(games.id, communityBriefs.gameId))
        .where(
          and(
            eq(communityBriefs.state, "open"),
            gt(communityBriefs.startsAt, new Date()),
            eq(games.visible, true),
          ),
        )
        .orderBy(communityBriefs.startsAt),
      u
        ? db
            .select()
            .from(communityBriefs)
            .where(eq(communityBriefs.email, u.email.toLowerCase()))
            .orderBy(desc(communityBriefs.created))
        : [],
    ]);
  return (
    <section id="comunidad" className="community-lab">
      <div>
        <p className="overline">Comunidad</p>
        <h2>Juega contra tus fans</h2>
        <p>
          Abre una cola para enfrentarte a tu audiencia en directo. Cada fan
          reserva con un alias y un correo. Al llenarse las plazas, se activa la
          lista de espera.
        </p>
        <p>
          Para competir 5v5, los clubes usan el cuadro, las salas y el arbitraje
          de FASE1.
        </p>
        <a className="link" href="#canal">
          Organizar una copa de clubes ↗
        </a>
        {events.map(({ b, g }) => (
          <Link
            className="community-event"
            key={b.id}
            href={"/creadores/retos/" + b.id}
          >
            <small>{g} · 1v1</small>
            <strong>{b.title} ↗</strong>
            <span>
              {b.capacity} plazas ·{" "}
              {b.startsAt.toLocaleDateString("es-ES", {
                timeZone: "Europe/Madrid",
              })}
            </span>
          </Link>
        ))}
      </div>
      <div className="feature-copy">
        <h3>
          {verified ? "Publica tu reto o pide apoyo" : "Presenta tu idea"}
        </h3>
        <p>
          {verified
            ? "Tu canal está verificado. Un reto 1v1 se publica al confirmar."
            : "Organización recibe la propuesta. Verificaremos tu canal antes de publicar un reto a tu nombre."}
        </p>
        <form className="op-form" action={propose}>
          <input type="hidden" name="empresa" />
          <label>
            Formato de comunidad
            <select name="mode">
              <option value="duelo">Reto 1v1 contra el creador</option>
              <option value="asesoria">
                Quiero ayuda para organizar una copa
              </option>
            </select>
          </label>
          <label>
            Nombre del evento
            <input name="title" required maxLength={90} />
          </label>
          <label>
            Canal de Twitch o YouTube
            <input
              name="channel"
              type="url"
              defaultValue={channel}
              readOnly={verified}
              required
            />
          </label>
          {!u && (
            <label>
              Correo del creador
              <input name="email" type="email" required />
            </label>
          )}
          <label>
            Juego del evento
            <select name="game">
              {gs.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            Día del evento
            <input name="start" type="date" required />
          </label>
          <small>Las reservas cierran a las 12:00 UTC del día elegido.</small>
          <label>
            Plazas para fans
            <input
              name="capacity"
              type="number"
              defaultValue={8}
              min={2}
              max={64}
              required
            />
          </label>
          <button className="cta">
            {verified ? "Confirmar evento" : "Enviar propuesta a FASE1"}
          </button>
        </form>
        {own.length > 0 && <h3>Mis propuestas</h3>}
        {own.map((b) => (
          <div key={b.id}>
            {b.title} · {briefStates[b.state]}{" "}
            {b.state === "open" ? (
              <Link className="link" href={"/creadores/retos/" + b.id}>
                Gestionar
              </Link>
            ) : (
              verified &&
              b.mode === "duelo" &&
              ["review", "pending"].includes(b.state) && (
                <form action={activate}>
                  <button className="link" name="id" value={b.id}>
                    Confirmar autoría y publicar
                  </button>
                </form>
              )
            )}
          </div>
        ))}
      </div>
    </section>
  );
}
