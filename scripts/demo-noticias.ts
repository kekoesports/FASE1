import { and, desc, eq } from "drizzle-orm";
import type { DB } from "../src/db";
import { games, news, rules, tournaments } from "../src/db/schema";

export async function seedDemoNews(db: DB) {
  await db.transaction(async tx => {
    const [game] = await tx.select().from(games).where(eq(games.slug,"valorant"));
    const [rule] = await tx.select().from(rules).where(and(eq(rules.gameId,game.id),eq(rules.status,"published"))).orderBy(desc(rules.effectiveAt)).limit(1);
    const start = new Date();
    start.setUTCDate(start.getUTCDate() + 14);
    start.setUTCHours(18,0,0,0);
    const slug = "copa-prisma";
    await tx.insert(tournaments).values({
      name:"Copa Prisma", slug, gameId:game.id, rulesId:rule?.id, slots:8, bestOf:3, confirmFive:true,
      points:{}, startsAt:start, registrationClosesAt:new Date(+start-86400000), checkinClosesAt:new Date(+start-1800000),
      status:"registration", prizes:["Cinco camisetas de la edición, una por titular","Una sesión de análisis de partida para el equipo finalista"],
    }).onConflictDoNothing();
    const [cup] = await tx.select().from(tournaments).where(eq(tournaments.slug,slug));
    await tx.insert(news).values({
      slug:"copa-prisma-abre-inscripciones", title:"La Copa Prisma abre ocho plazas en VALORANT",
      excerpt:"De cuartos a la final en tres series. La nueva copa de FASE1 convoca a ocho clubes y reserva un premio para cada finalista.",
      body:`## Tres series para levantar la copa
Los ocho quintetos arrancan en cuartos de final. Cada cruce se disputa **al mejor de tres mapas**: el primero que gana dos pasa de ronda. Para llevarse el título hay que ganar cuartos, semifinal y final.

## Cómo presentar a tu quinteto
- La capitanía de un club admitido abre la ficha del torneo y presenta a sus cinco titulares antes del cierre de inscripciones.
- Una vez cerrado el registro, la capitanía vuelve a la ficha para hacer el **check-in**. Este paso confirma que el equipo va a jugar.
- Cuando se publique el cuadro, cada quinteto encontrará allí a su rival y podrá entrar en la sala del encuentro.

## Qué se llevan los finalistas
El trofeo quedará en el palmarés del club campeón. Además, hay un premio de equipo para cada lado de la final. El reparto por puesto figura a continuación.`,
      section:"competicion", gameId:game.id, tournamentId:cup.id, status:"published", publishAt:new Date(),
      coverAlt:"Jugador con auriculares bajo la iluminación del escenario y logotipo de VALORANT.",
    }).onConflictDoNothing();

    const updates = [
      {
        slug:"korvax-levanta-la-copa", cup:"copa-orbita",
        previous:"La primera Copa Órbita termina con KORVAX levantando el título. Puedes consultar cada cruce y su marcador en el cuadro del torneo.",
        body:`## Una final decidida en el tercer mapa
KORVAX y Melilla Titans se repartieron los dos primeros mapas de la final de CS2. Con la serie empatada, el tercer mapa decidió la primera Copa Órbita: **2–1 para KORVAX** y subcampeonato para Melilla.

## El camino hasta el trofeo
Cuatro equipos entraron en el cuadro y solo los ganadores de las dos semifinales accedieron a la serie por el título. En la ficha de la copa puedes recorrer cada cruce, abrir el acta del encuentro y consultar su marcador oficial.`,
      },
      {
        slug:"proxima-orbita", cup:"copa-orbita-ii",
        previous:"Los capitanes de clubes admitidos ya pueden presentar cinco titulares. El check-in abrirá al cerrar las inscripciones.",
        body:`## Dos victorias separan al campeón del título
La segunda Copa Órbita reúne a cuatro clubes de Counter-Strike 2. Los dos ganadores de semifinales se citan en la final. En cada serie, el primero que se apunta dos mapas avanza.

## Del registro al primer encuentro
- La capitanía presenta a cinco titulares desde la ficha del torneo.
- Al cerrar las inscripciones, confirma la asistencia de su club durante el check-in.
- Una vez publicado el cuadro, abre el cruce para consultar el rival y entrar en la sala de partido.`,
      },
    ];
    for (const update of updates) {
      const [event] = await tx.select({id:tournaments.id}).from(tournaments).where(eq(tournaments.slug,update.cup));
      if (event) await tx.update(news).set({body:update.body,tournamentId:event.id})
        .where(and(eq(news.slug,update.slug),eq(news.body,update.previous)));
    }
  });
}
