import {
  registerClub,
  freezeRosters,
  checkIn,
  generateBracket,
  applyOfficialResult,
  publishStandings,
} from "../src/lib/competition";
import { reserveHost } from "../src/lib/cs2-host";
import { eq, and, like, sql } from "drizzle-orm";
import type { DB } from "../src/db";
import * as s from "../src/db/schema";
export async function seedCommunity(db: DB) {
  await db.transaction(async (tx) => {
    const games = await tx.select().from(s.games),
      clubs = await tx.select().from(s.clubs);
    for (const [slug, game, kind, title, detail] of [
      [
        "korvax",
        "counter-strike-2",
        "jugador",
        "Rifle de apoyo para el quinteto",
        "Dos entrenamientos entre semana y disponibilidad para el GSL de los sábados.",
      ],
      [
        "melilla-titans",
        "league-of-legends",
        "creador",
        "Caster para las jornadas de liga",
        "Buscamos una voz en español para narrar, preparar las previas y entrevistar a la plantilla.",
      ],
      [
        "oxygen-gaming",
        "valorant",
        "jugador",
        "Suplente flexible para el Open",
        "Indica tus dos agentes principales y qué días puedes entrenar con el equipo.",
      ],
    ]) {
      const c = clubs.find((c) => c.slug === slug),
        g = games.find((g) => g.slug === game);
      if (!c || !g) continue;
      if (
        !(
          await tx
            .select()
            .from(s.vacancies)
            .where(
              and(eq(s.vacancies.clubId, c.id), eq(s.vacancies.title, title)),
            )
        ).length
      )
        await tx
          .insert(s.vacancies)
          .values({ clubId: c.id, gameId: g.id, kind, title, detail });
    }
    await tx
      .update(s.sponsors)
      .set({ partnerClass: "tecnologia" })
      .where(eq(s.sponsors.name, "ClipHub"));
    await tx
      .update(s.sponsors)
      .set({ partnerClass: "institucional" })
      .where(eq(s.sponsors.name, "Ayuntamiento de Melilla"));
    // Solo la demo de creadores llama a esta siembra. Son campañas del directorio.
    for (const [name,partnerClass,description] of [
      ["Nexo Grid","tecnologia","Servidores de entrenamiento y salas de calentamiento para las jornadas de CS2."],
      ["Campus Umbral","institucional","Aulas para talleres de realización y narración de partidos."],
      ["Punto Respawn","general","Camisetas de entrenamiento y equipaciones para clubes de cantera."]
    ] as const){
      if(!(await tx.select({id:s.sponsors.id}).from(s.sponsors).where(and(eq(s.sponsors.name,name),eq(s.sponsors.placement,"directorio")))).length)
        await tx.insert(s.sponsors).values({name,partnerClass,description,placement:"directorio",url:"",tier:"colaborador"});
    }
    await tx
      .update(s.news)
      .set({ section: "clubes" })
      .where(like(s.news.title, "%plantilla%"));
    const [owner] = await tx
      .select()
      .from(s.users)
      .where(eq(s.users.email, "vega@copa.test"));
    const game = games.find((g) => g.slug === "valorant");
    if (
      owner &&
      game &&
      !(
        await tx
          .select()
          .from(s.communityBriefs)
          .where(eq(s.communityBriefs.title, "La arena de Vega"))
      ).length
    ) {
      const [b] = await tx
        .insert(s.communityBriefs)
        .values({
          ownerId: owner.id,
          email: owner.email,
          channel: "https://vega.example.test",
          title: "La arena de Vega",
          mode: "duelo",
          state: "open",
          capacity: 4,
          gameId: game.id,
          startsAt: new Date(Date.now() + 7 * 86400000),
        })
        .returning();
      await tx
        .insert(s.fanEntries)
        .values(
          ["Freya", "Lumen", "Siro"].map((alias, i) => ({
            briefId: b.id,
            alias,
            email: "fan" + i + "@example.test",
          })),
        );
    }
    await tx
      .update(s.tournaments)
      .set({
        prizes: [
          "Camisetas de la edición para el quinteto campeón",
          "Sesión de análisis de una partida",
          "Pack digital de retransmisión",
        ],
      })
      .where(
        and(
          sql`jsonb_array_length(${s.tournaments.prizes})=0`,
          sql`(${s.tournaments.name} ilike '%umbral%' or ${s.tournaments.slug} in ('gsl-semanal','copa-bruma-academia'))`,
        ),
      );
    if (
      game &&
      !(
        await tx
          .select()
          .from(s.seasons)
          .where(
            and(
              eq(s.seasons.gameId, game.id),
              eq(s.seasons.name, "Liga Horizonte"),
            ),
          )
      ).length
    ) {
      const [org] = await tx
        .select()
        .from(s.users)
        .where(eq(s.users.email, "organizacion@copa.test"));
      const [rule] = await tx
        .select()
        .from(s.rules)
        .where(
          and(eq(s.rules.gameId, game.id), eq(s.rules.status, "published")),
        );
      const [season] = await tx
        .insert(s.seasons)
        .values({
          gameId: game.id,
          name: "Liga Horizonte",
          year: new Date().getFullYear(),
        })
        .returning();
      for (const [i, pair] of [
        ["korvax", "melilla-titans"],
        ["melilla-titans", "oxygen-gaming"],
      ].entries()) {
        const day = 86400000,
          start = new Date(Date.now() - (4 - 2 * i) * day),
          close = new Date(+start - day),
          check = new Date(+start - 60000);
        const [edition] = await tx
          .insert(s.tournaments)
          .values({
            gameId: game.id,
            seasonId: season.id,
            rulesId: rule.id,
            name: "Horizonte · Etapa " + (i + 1),
            slug: "horizonte-" + (i + 1),
            startsAt: start,
            registrationClosesAt: close,
            checkinClosesAt: check,
            slots: 2,
            bestOf: 1,
            status: "registration",
            points: { "1": 100, "2": 60 },
          })
          .returning();
        const rs = [];
        for (const slug of pair) {
          const c = clubs.find((c) => c.slug === slug)!;
          const members = await tx
            .select()
            .from(s.clubMembers)
            .where(
              and(
                eq(s.clubMembers.gameId, game.id),
                eq(s.clubMembers.clubId, c.id),
                sql`left_at is null`,
              ),
            )
            .orderBy(s.clubMembers.id);
          const r = await registerClub(tx, {
            clubId: c.id,
            tournamentId: edition.id,
            starterIds: members.slice(0, 5).map((m) => m.playerId),
            now: new Date(+close - day),
          });
          rs.push(r);
        }
        await freezeRosters(tx, edition.id, close);
        for (const r of rs)
          await checkIn(tx, {
            registrationId: r.id,
            at: new Date(+check - 60000),
          });
        await generateBracket(tx, edition.id, {at:new Date(edition.checkinClosesAt.getTime()+1)});
        const [m] = await tx
          .select()
          .from(s.matches)
          .where(eq(s.matches.tournamentId, edition.id));
        await applyOfficialResult(tx, {
          matchId: m.id,
          scoreA: m.regAId === rs[0].id ? 1 : 0,
          scoreB: m.regAId === rs[0].id ? 0 : 1,
          reason: "Resultado de demostración · Liga Horizonte",
        });
        await publishStandings(tx, season.id, org.id);
      }
    }
    const [gsl] = await tx
      .select()
      .from(s.tournaments)
      .where(eq(s.tournaments.slug, "gsl-semanal"));
    if (gsl) {
      const rooms = await tx
        .select()
        .from(s.matches)
        .where(eq(s.matches.tournamentId, gsl.id));
      for (const m of rooms)
        await reserveHost(tx, m.id, "192.0.2.10:27015", true);
    }
    for (const [title, audience, cost, stock] of [
      ["Pack de fondos FASE1", "player", 5, 50],
      ["Camiseta de entrenamiento", "player", 80, 4],
      ["Camiseta KORVAX", "player", 120, 2],
      ["Camiseta Melilla Titans", "player", 120, 2],
      ["Tarjeta Steam 5 €","player",60,8],
      ["Tarjeta Steam 10 €","player",115,4],
      ["Tarjeta Steam 20 €","player",220,2],
      ["Revisión de una demo con un entrenador", "club", 40, 6],
    ] as const) {
      if (
        !(await tx.select().from(s.rewards).where(eq(s.rewards.title, title)))
          .length
      )
        await tx.insert(s.rewards).values({ title, audience, cost, stock });
    }
  });
}
