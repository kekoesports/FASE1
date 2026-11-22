import { getDb } from "@/db";
import { broadcasts, games, tournaments, clubs } from "@/db/schema";
import { eq } from "drizzle-orm";
import { requirePermission, back } from "@/lib/guard";
import { Flash } from "@/components/flash";
const path = "/admin/emisiones";
async function save(f: FormData) {
  "use server";
  await requirePermission("tournaments.edit");
  const db = getDb();
  if (f.has("end")) {
    await db
      .update(broadcasts)
      .set({ liveUntil: new Date(), automatic: false })
      .where(eq(broadcasts.id, Number(f.get("end"))));
    back(path, "ok", "Emisión finalizada.");
  }
  const channel = String(f.get("channel")).trim(),
    label = String(f.get("label")).trim(),
    tId = Number(f.get("tournament")),
    club = Number(f.get("club")),
    game = Number(f.get("game"));
  if (
    !/^https:\/\/(?:www\.)?(?:twitch\.tv\/[a-zA-Z0-9_]+|youtube\.com\/(?:watch\?v=[\w-]+|@[\w.-]+\/live|live\/[\w-]+))$/.test(
      channel,
    ) ||
    !label ||
    label.length > 80 ||
    (!tId && !club)
  )
    back(
      path,
      "error",
      "Indica club o torneo, nombre y enlace directo de Twitch o YouTube.",
    );
  if (tId) {
    const [t] = await db
      .select()
      .from(tournaments)
      .where(eq(tournaments.id, tId));
    if (t?.gameId !== game || t.status !== "live")
      back(path, "error", "Elige un torneo en juego de ese circuito.");
  }
  const automatic = f.get("automatic") === "on";
  if (
    automatic &&
    (!/twitch\.tv\//.test(channel) ||
      !process.env.TWITCH_CLIENT_ID ||
      !process.env.TWITCH_CLIENT_SECRET)
  )
    back(
      path,
      "error",
      "El seguimiento requiere un canal Twitch y las credenciales de la aplicación.",
    );
  const hours = Number(f.get("hours"));
  if (![1, 2, 4, 8].includes(hours))
    back(path, "error", "Duración incorrecta.");
  await db
    .insert(broadcasts)
    .values({
      gameId: game,
      clubId: club || null,
      tournamentId: tId || null,
      label,
      channel,
      automatic,
      liveUntil: new Date(Date.now() + (automatic ? 0 : hours * 3600000)),
    });
  back(
    path,
    "ok",
    automatic
      ? "Canal en seguimiento. Aparecerá cuando emita en este juego."
      : "Canal en directo publicado.",
  );
}
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ ok?: string; error?: string }>;
}) {
  await requirePermission("tournaments.edit");
  const db = getDb();
  const [gs, ts, cs, bs] = await Promise.all([
    db.select().from(games),
    db.select().from(tournaments).where(eq(tournaments.status, "live")),
    db.select().from(clubs).where(eq(clubs.admission, "approved")),
    db.select().from(broadcasts),
  ]);
  return (
    <>
      <h1>Mesa de retransmisión</h1>
      <Flash {...await searchParams} />
      <form action={save} className="op-form">
        <label>
          Canal o creador
          <input name="label" required />
        </label>
        <label>
          Enlace de emisión
          <input name="channel" type="url" required />
        </label>
        <label>
          Circuito
          <select name="game">
            {gs.map((g) => (
              <option value={g.id} key={g.id}>
                {g.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          Club asociado
          <select name="club">
            <option value="">Organización</option>
            {cs.map((c) => (
              <option value={c.id} key={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          Torneo oficial
          <select name="tournament">
            <option value="">Solo club</option>
            {ts.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          <input type="checkbox" name="automatic" /> Detectar directos del juego
          automáticamente en Twitch
        </label>
        <label>
          Caducidad manual
          <select name="hours">
            {[1, 2, 4, 8].map((n) => (
              <option key={n} value={n}>
                {n} h
              </option>
            ))}
          </select>
        </label>
        <button className="cta">Guardar emisión</button>
      </form>
      {bs
        .filter((b) => b.automatic || +b.liveUntil > Date.now())
        .map((b) => (
          <form action={save} key={b.id}>
            {b.label} ·{" "}
            {b.automatic ? "Seguimiento Twitch" : "Confirmación manual"}{" "}
            <button name="end" value={b.id}>
              Finalizar emisión
            </button>
          </form>
        ))}
    </>
  );
}

export const metadata={title:"Emisiones · Panel"};
