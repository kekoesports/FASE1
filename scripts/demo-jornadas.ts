import { and, eq, isNull } from "drizzle-orm";
import type { DB } from "../src/db";
import * as s from "../src/db/schema";
import {
  registerClub,
  freezeRosters,
  checkIn,
  generateBracket,
  reportResult,
} from "../src/lib/competition";
import { previewRoles, previewPassword } from "../src/lib/creator-demo";
import { hashPassword } from "../src/lib/password";
import { prepareMatch } from "../src/lib/room-prep";

export async function seedJornadas(db: DB) {
  await db.insert(s.users).values({email:previewRoles.guardiaQA.email,role:"admin",passwordHash:hashPassword(previewPassword)}).onConflictDoNothing();
  for (const [gameSlug, format, slug, name] of [
    ["counter-strike-2", "gsl", "arena-de-vetos", "Arena de Vetos · Laboratorio"],
    ["counter-strike-2", "gsl", "gsl-semanal", "GSL · Semana de Arena"],
    [
      "league-of-legends",
      "groups",
      "liga-de-grupos",
      "Liga de las Cuatro Casas",
    ],
  ]) {
    await db.transaction(async (tx) => {
      const [game] = await tx
        .select()
        .from(s.games)
        .where(eq(s.games.slug, gameSlug));
      const [old] = await tx
        .select()
        .from(s.tournaments)
        .where(
          and(eq(s.tournaments.slug, slug), eq(s.tournaments.gameId, game.id)),
        );
      if (old) return;
      const [rule] = await tx
        .select()
        .from(s.rules)
        .where(
          and(eq(s.rules.gameId, game.id), eq(s.rules.status, "published")),
        );
      const start = new Date();
      start.setUTCDate(start.getUTCDate() + 6);
      start.setUTCHours(19, 0, 0, 0);
      const day = 86400000,
        close = new Date(+start - 8 * day),
        check = new Date(+start - 7 * day);
      const [cup] = await tx
        .insert(s.tournaments)
        .values({
          slug,
          name,
          format,
          gameId: game.id,
          rulesId: rule.id,
          startsAt: start,
          registrationClosesAt: close,
          checkinClosesAt: check,
          status: "registration",
          slots: 4,
          bestOf: 3,
          confirmFive: true,
          points: {},
        })
        .returning();
      for (const clubSlug of [
        "korvax",
        "oxygen-gaming",
        "atlas-five",
        "melilla-titans",
      ]) {
        const [club] = await tx
          .select()
          .from(s.clubs)
          .where(eq(s.clubs.slug, clubSlug));
        const members = await tx
          .select()
          .from(s.clubMembers)
          .where(
            and(
              eq(s.clubMembers.clubId, club.id),
              eq(s.clubMembers.gameId, game.id),
              isNull(s.clubMembers.leftAt),
            ),
          )
          .orderBy(s.clubMembers.id);
        for (let i = members.length; i < 7; i++) {
          const [p] = await tx
            .insert(s.players)
            .values({
              nick: club.tag + "_" + game.short + "_J" + (i + 1),
              mainGameId: game.id,
            })
            .returning();
          const [m] = await tx
            .insert(s.clubMembers)
            .values({
              clubId: club.id,
              playerId: p.id,
              gameId: game.id,
              role: i === 0 ? "captain" : "player",
            })
            .returning();
          members.push(m);
        }
        const captain = members.find((m) => m.role === "captain");
        if (!captain) throw Error("Falta capitán " + clubSlug);
        const ordered = [
          captain,
          ...members.filter((m) => m.id !== captain.id),
        ];
        await registerClub(tx, {
          tournamentId: cup.id,
          clubId: club.id,
          starterIds: ordered.slice(0, 5).map((m) => m.playerId),
          benchIds: ordered.slice(5, 7).map((m) => m.playerId),
          now: new Date(+close - day),
        });
        if (format === "gsl" && clubSlug === "melilla-titans") {
          const [player] = await tx
            .select()
            .from(s.players)
            .where(eq(s.players.id, captain.playerId));
          if (!player.userId) {
            const [user] = await tx
              .insert(s.users)
              .values({
                email: previewRoles.rivalMelillaCs.email,
                passwordHash: await hashPassword(previewPassword),
                role: "player",
              })
              .returning();
            await tx
              .update(s.players)
              .set({ userId: user.id })
              .where(eq(s.players.id, player.id));
          }
        }
        if (!club.showcase)
          await tx
            .update(s.clubs)
            .set({
              showcase: {
                history:
                  "En esta temporada de ejemplo, " +
                  club.name +
                  " reúne una academia y un primer equipo. Sus capitanías organizan entrenamientos por juego y preparan una convocatoria distinta para cada jornada.",
                sponsors: ["SOCIALPRO · patrocinio de ejemplo"],
                social: clubSlug === "korvax" ? "https://korvax.club" : "",
                video: "/emision-demo",
              },
            })
            .where(eq(s.clubs.id, club.id));
        if (format === "gsl" && clubSlug === "korvax")
          await tx
            .insert(s.broadcasts)
            .values({
              gameId: game.id,
              clubId: club.id,
              tournamentId: cup.id,
              label: "Pulso Live · Mesa de análisis",
              channel: "/emision-demo",
              demo: true,
              liveUntil: new Date(+start + day),
            });
      }
      await freezeRosters(tx, cup.id, close);
      const regs = await tx
        .select()
        .from(s.registrations)
        .where(eq(s.registrations.tournamentId, cup.id));
      for (const reg of regs)
        await checkIn(tx, {
          registrationId: reg.id,
          at: new Date(+check - 60000),
        });
      await generateBracket(tx, cup.id, {at:new Date(cup.checkinClosesAt.getTime()+1)});
    });
  }
  for (const [placement, name] of [
    ["counter-strike-2/gsl-semanal", "SOCIALPRO"],
    ["league-of-legends/liga-de-grupos", "ClipHub"],
  ]) {
    const [partner] = await db
      .select()
      .from(s.sponsors)
      .where(eq(s.sponsors.placement, placement));
    if (!partner)
      await db
        .insert(s.sponsors)
        .values({
          placement,
          name,
          url: "/contacto#marcas",
          tier: "principal",
          category: "general",
          active: true,
          headline: "Patrocinio de ejemplo",
          description: "Partner de esta edición de demostración.",
        });
  }
  const [group] = await db
    .select()
    .from(s.tournaments)
    .where(eq(s.tournaments.slug, "liga-de-grupos"));
  const first = await db
    .select()
    .from(s.matches)
    .where(and(eq(s.matches.tournamentId, group.id), eq(s.matches.round, 1)));
  for (const m of first) {
    if (m.status !== "scheduled" || m.prep || !m.regAId || !m.regBId) continue;
    await db.transaction(async (tx) => {
      let version = m.version;
      const teams = [];
      for (const id of [m.regAId!, m.regBId!]) {
        const [reg] = await tx
          .select()
          .from(s.registrations)
          .where(eq(s.registrations.id, id));
        const [captain] = await tx
          .select()
          .from(s.clubMembers)
          .where(
            and(
              eq(s.clubMembers.clubId, reg.clubId),
              eq(s.clubMembers.gameId, group.gameId),
              eq(s.clubMembers.role, "captain"),
              isNull(s.clubMembers.leftAt),
            ),
          );
        await prepareMatch(tx, captain.playerId, {
          id: m.id,
          reg: id,
          op: "lineup",
          version: version++,
          values: reg.starterIds!.map(String),
        });
        teams.push(reg.clubId);
      }
      for (const clubId of teams)
        await reportResult(tx, { matchId: m.id, clubId, scoreA: 2, scoreB: 1 });
    });
  }
}
