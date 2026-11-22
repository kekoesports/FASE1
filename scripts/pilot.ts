import "dotenv/config";
import { and, eq } from "drizzle-orm";
import { createDb } from "../src/db";
import {
  users,
  games,
  trophyTypes,
  tournaments,
  news,
  sponsors,
} from "../src/db/schema";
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
  if (process.argv.includes("--socialpro")) {
    const [existing] = await db
      .select({ id: sponsors.id })
      .from(sponsors)
      .where(
        and(eq(sponsors.placement, "home"), eq(sponsors.name, "SOCIALPRO")),
      );
    if (!existing)
      await db
        .insert(sponsors)
        .values({
          name: "SOCIALPRO",
          url: "https://socialpro.es/para-creadores#aplica",
          tier: "principal",
          placement: "home",
          headline: "¿Creas contenido de gaming?",
          description:
            "Presenta tu canal a SocialPro para trabajar con marcas que encajen con tu comunidad.",
          creative: "socialpro",
        });
  }
  if (process.argv.includes("--noticias")) {
    const [game] = await db
      .select()
      .from(games)
      .where(eq(games.slug, "valorant"));
    const articles = [
      {
        slug: "guia-del-open-inaugural",
        title: "Así se juega el Open Inaugural",
        gameId: game.id,
        excerpt:
          "Cinco titulares, un capitán y un cuadro de eliminación directa.",
        body: "El capitán presenta al club desde Mi equipo. Tras la admisión de FASE1, puede entrar en la ficha del Open, seleccionar a los cinco titulares y confirmar la inscripción.\n\nCuando se abre el check-in, el capitán confirma la asistencia. En la ficha del torneo se publican los cruces y los resultados oficiales.",
      },
      {
        slug: "convocatoria-creadores",
        title: "Abrimos la convocatoria de creadores",
        excerpt: "Presenta tu canal y diseña un torneo para tu comunidad.",
        body: "En Creadores puedes enviar el enlace público de tu canal, tus seguidores actuales y la idea del torneo. La organización revisa cada solicitud.\n\nCon tu canal verificado podrás elegir el juego, las plazas, las fechas y el reglamento, abrir la inscripción y publicar tu cuadro.",
      },
      {
        slug: "admision-clubes",
        title: "Cómo solicitar acceso con tu club",
        excerpt:
          "El recorrido de un equipo desde su presentación hasta el check-in.",
        body: "Crea tu cuenta, forma un club e invita a tu plantilla. El capitán envía la presentación desde Mi equipo y allí mismo consulta la decisión.\n\nUn club admitido puede inscribirse en los torneos con plazas y plazos abiertos. El distintivo partner se concede por separado.",
      },
    ];
    for (const [i, article] of articles.entries())
      await db
        .insert(news)
        .values({
          ...article,
          status: "published",
          publishAt: new Date(Date.now() - i * 60000),
          authorId: admin.id,
        })
        .onConflictDoNothing();
  }
  console.log("Organización preparada.");
} finally {
  await db.$client.end();
}
