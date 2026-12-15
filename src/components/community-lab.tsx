import { ArrowUpRight, CalendarDays, SlidersHorizontal } from "lucide-react";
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
      <div className="challenge-column">
        <header className="challenge-art">
          <p className="overline">Retos de comunidad</p>
          <h2>Juega contra<br/><em>tus fans.</em></h2>
          <p>Enfréntate a tu audiencia en directo. Cada fan reserva su turno con un alias y un correo. Cuando se llenan las plazas, se abre la lista de espera.</p>
        </header>
        {events.length>0 && <h3 className="challenge-list-title">Retos abiertos</h3>}
        {events.map(({ b, g }) => (
          <Link
            className="community-event"
            key={b.id}
            href={"/creadores/retos/" + b.id}
          >
            <div className="challenge-date"><b>{b.startsAt.toLocaleDateString("es-ES",{day:"2-digit",timeZone:"Europe/Madrid"})}</b><span>{b.startsAt.toLocaleDateString("es-ES",{month:"short",timeZone:"Europe/Madrid"})}</span></div>
            <div><small>{g} · 1v1</small><strong>{b.title}</strong><span>{b.capacity} plazas para fans</span></div><ArrowUpRight size={19} aria-hidden/>
          </Link>
        ))}
        <a className="club-format-link" href="#canal">Organizar una copa de clubes 5v5 <ArrowUpRight size={16}/></a>
      </div>
      <div className="feature-copy challenge-editor">
        <SlidersHorizontal className="editor-icon" size={24} aria-hidden/>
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
            <input placeholder="Ej. La arena de Vega" name="title" required maxLength={90} />
          </label>
          <label className="wide-field">
            Canal de Twitch o YouTube
            <input
              name="channel" placeholder="https://"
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
          <div className="challenge-submit"><small><CalendarDays size={16}/> Las reservas cierran a las 12:00 UTC del día elegido.</small><button className="cta">
            {verified ? "Confirmar evento" : "Enviar propuesta a FASE1"}
          </button></div>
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
