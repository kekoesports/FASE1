import "dotenv/config";
import { eq } from "drizzle-orm";
import { createDb } from "../src/db";
import { users, games, trophyTypes, tournaments } from "../src/db/schema";
import { hashPassword } from "../src/lib/password";
import { createOpen } from "../src/lib/pilot";

const db = createDb();
try {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase(),
    pw = process.env.ADMIN_PASSWORD;
  if (!email || !pw || pw.length < 12)
    throw new Error(
      "Configura ADMIN_EMAIL y ADMIN_PASSWORD (12 caracteres o más).",
    );
  const admin = await db.transaction(async (tx) => {
    await tx
      .insert(users)
      .values({ email, passwordHash: hashPassword(pw), role: "admin" })
      .onConflictDoNothing();
    const [u] = await tx.select().from(users).where(eq(users.email, email));
    if (u.role !== "admin")
      throw new Error(
        "El correo pertenece a una cuenta sin permisos de organización.",
      );
    await tx
      .insert(games)
      .values([
        {
          name: "VALORANT",
          slug: "valorant",
          short: "VAL",
          accent: "#ff7387",
          sort: 1,
        },
        {
          name: "League of Legends",
          slug: "league-of-legends",
          short: "LOL",
          accent: "#a79aff",
          sort: 2,
        },
        {
          name: "Counter-Strike 2",
          slug: "counter-strike-2",
          short: "CS2",
          accent: "#ffb557",
          sort: 3,
        },
      ])
      .onConflictDoNothing();
    await tx
      .insert(trophyTypes)
      .values([
        { code: "open_champion", name: "Campeón de Open", tier: "gold" },
        { code: "open_finalist", name: "Finalista de Open", tier: "silver" },
        {
          code: "season_champion",
          name: "Campeón de temporada",
          tier: "season",
        },
      ])
      .onConflictDoNothing();
    return u;
  });
  if (
    process.argv.includes("--primer-torneo") &&
    !(await db.select().from(tournaments).limit(1)).length
  ) {
    const [g] = await db.select().from(games).where(eq(games.slug, "valorant"));
    const start = new Date();
    start.setUTCDate(start.getUTCDate() + 7);
    start.setUTCHours(18, 0, 0, 0);
    await createOpen(db, admin.id, {
      name: "Open Inaugural",
      seasonName: "Circuito FASE1 · " + start.getUTCFullYear(),
      gameId: g.id,
      slots: 8,
      bestOf: 3,
      timezone: "Europe/Madrid",
      startsAt: start,
      registrationClosesAt: new Date(+start - 86400000),
      checkinClosesAt: new Date(+start - 900000),
      regulation:
        "Eliminación simple al mejor de tres mapas. Cada club inscribe cinco titulares. El capitán confirma la asistencia antes del cierre. Los equipos ausentes quedan fuera del cuadro. Ambos capitanes validan el marcador. En caso de discrepancia, el árbitro resuelve y firma el acta.",
    });
  }
  console.log("Organización preparada.");
} finally {
  await db.$client.end();
}
