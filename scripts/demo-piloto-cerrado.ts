import { and, asc, eq, isNull } from "drizzle-orm";
import type { DB } from "../src/db";
import {
  games,
  clubs,
  clubMembers,
  tournaments,
  rules,
} from "../src/db/schema";
import { registerClub, freezeRosters } from "../src/lib/competition";

// La edición nace con sus cuatro inscripciones cerradas en una sola transacción.
export async function seedClosedPilot(db: DB) {
  await db.transaction(async (tx) => {
    const slug = "piloto-cuatro-clubes";
    const [existing] = await tx
      .select({ id: tournaments.id })
      .from(tournaments)
      .where(eq(tournaments.slug, slug));
    if (existing) return;
    const [game] = await tx
      .select()
      .from(games)
      .where(eq(games.slug, "valorant"));
    const start = new Date();
    start.setUTCDate(start.getUTCDate() + 1);
    start.setUTCHours(18, 30, 0, 0);
    const now = new Date();
    const [rule] = await tx
      .select()
      .from(rules)
      .where(and(eq(rules.gameId, game.id), eq(rules.status, "published")))
      .orderBy(asc(rules.id))
      .limit(1);
    const [cup] = await tx
      .insert(tournaments)
      .values({
        name: "Piloto cerrado · Cuatro clubes",
        slug,
        gameId: game.id,
        rulesId: rule?.id,
        startsAt: start,
        checkinClosesAt: new Date(+start - 15 * 60000),
        registrationClosesAt: now,
        confirmFive: true,
        slots: 4,
        status: "registration",
        bestOf: 3,
        points: {},
      })
      .returning();
    for (const slug of [
      "oxygen-gaming",
      "korvax",
      "melilla-titans",
      "atlas-five",
    ]) {
      const [club] = await tx.select().from(clubs).where(eq(clubs.slug, slug));
      const roster = await tx
        .select()
        .from(clubMembers)
        .where(
          and(
            eq(clubMembers.clubId, club.id),
            eq(clubMembers.gameId, game.id),
            isNull(clubMembers.leftAt),
          ),
        )
        .orderBy(asc(clubMembers.id));
      const captain = roster.find((member) => member.role === "captain");
      if (!captain)
        throw new Error("Falta la capitanía de VALORANT de " + club.name);
      const selected = [
        captain,
        ...roster.filter((m) => m.id !== captain.id),
      ].slice(0, 5);
      await registerClub(tx, {
        tournamentId: cup.id,
        clubId: club.id,
        now,
        starterIds: selected.map((m) => m.playerId),
        benchIds: [],
      });
    }
    await freezeRosters(tx, cup.id, now);
  });
}
