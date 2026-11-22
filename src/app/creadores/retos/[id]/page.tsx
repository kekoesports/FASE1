import { and, eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { getDb } from "@/db";
import { communityBriefs, fanEntries, games } from "@/db/schema";
import { currentUser } from "@/lib/auth";
import { Shell } from "@/components/shell";
import { Flash } from "@/components/flash";
import { Container } from "@/components/ui";
import { joinChallenge, manageChallenge } from "../actions";
export default async function Page({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ ok?: string; error?: string }>;
}) {
  const raw = (await params).id;
  if (!/^\d{1,9}$/.test(raw)) notFound();
  const id = Number(raw),
    db = getDb(),
    u = await currentUser();
  const [r] = await db
    .select({ b: communityBriefs, g: games.name })
    .from(communityBriefs)
    .innerJoin(games, eq(games.id, communityBriefs.gameId))
    .where(and(eq(communityBriefs.id, id), eq(games.visible, true)));
  if (
    !r ||
    r.b.mode !== "duelo" ||
    !["open", "closed"].includes(r.b.state) ||
    !r.b.ownerId
  )
    notFound();
  const { b, g } = r,
    manager = u && (u.id === b.ownerId || u.role === "admin"),
    rows = await db
      .select()
      .from(fanEntries)
      .where(and(eq(fanEntries.briefId, id), eq(fanEntries.state, "active")))
      .orderBy(fanEntries.id);
  return (
    <Shell>
      <Container className="landing-wrap">
        <header className="club-mast feature-copy">
          <small>{g} · RETO 1v1</small>
          <h1>{b.title}</h1>
          <p>
            {b.startsAt.toLocaleDateString("es-ES", {
              timeZone: "Europe/Madrid",
            })}{" "}
            · {Math.min(rows.length, b.capacity)} / {b.capacity} plazas ·{" "}
            {Math.max(0, rows.length - b.capacity)} en espera
          </p>
          <a className="cta" href={b.channel} rel="noopener noreferrer">
            Ver canal del creador ↗
          </a>
        </header>
        <Flash {...await searchParams} />
        {b.state === "open" && +b.startsAt > Date.now() ? (
          <form className="op-form" action={joinChallenge}>
            <h2>Reserva tu turno</h2>
            <input type="hidden" name="id" value={id} />
            <input type="hidden" name="empresa" />
            <label>
              Alias público
              <input name="alias" required maxLength={50} />
            </label>
            <label>
              Correo de contacto
              <input type="email" name="email" required />
            </label>
            <small>
              Tu alias aparece en la cola. Solo la organización y el creador ven
              el correo.
            </small>
            <button className="cta">
              {rows.length < b.capacity
                ? "Reservar plaza"
                : "Entrar en lista de espera"}
            </button>
          </form>
        ) : (
          <p>Reservas cerradas.</p>
        )}
        <section className="feature-copy">
          <h2>Orden de juego</h2>
          {!rows.length && <p>La cola está vacía.</p>}
          {rows.map((f, i) => (
            <div className="queue-row" key={f.id}>
              <b>
                {i + 1}. {f.alias}
              </b>
              <span>{i < b.capacity ? "Convocado" : "En espera"}</span>
              {manager && (
                <>
                  <a href={"mailto:" + f.email}>{f.email}</a>
                  {b.state === "open" && (
                    <form action={manageChallenge}>
                      <input type="hidden" name="id" value={id} />
                      <button className="link" name="remove" value={f.id}>
                        Liberar plaza de {f.alias}
                      </button>
                    </form>
                  )}
                </>
              )}
            </div>
          ))}
        </section>
        {manager && b.state === "open" && (
          <form action={manageChallenge}>
            <input type="hidden" name="id" value={id} />
            <button className="cta secondary" name="end">
              Cerrar reto
            </button>
          </form>
        )}
      </Container>
    </Shell>
  );
}
