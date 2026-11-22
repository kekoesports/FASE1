import { authenticate } from "@/lib/login";
import { beforeAll, afterAll, expect, it } from "vitest";
import { asc, eq, and } from "drizzle-orm";
import { freshDb } from "./helpers";
import type { DB } from "@/db";
import * as s from "@/db/schema";
import { createOpen } from "@/lib/pilot";
import {
  applyOfficialResult,
  registerClub,
  checkIn,
  freezeRosters,
  generateBracket,
} from "@/lib/competition";
let db: DB;
beforeAll(async () => {
  db = await freshDb();
});
afterAll(async () => {
  await db.$client.end();
});
it("cierra tres Opens con 64 clubes, impide la plaza 65 y registra los 189 resultados", async () => {
  const [org] = await db
    .select()
    .from(s.users)
    .where(eq(s.users.role, "admin"));
  const games = await db
    .select()
    .from(s.games)
    .where(eq(s.games.visible, true));
  expect(games).toHaveLength(3);
  const clubs = await db
    .insert(s.clubs)
    .values(
      Array.from({ length: 65 }, (_, i) => ({
        name: "Club de aforo " + i,
        tag: "T" + i,
        slug: "aforo-" + i,
        admission: "approved",
      })),
    )
    .returning();
  const players = await db
    .insert(s.players)
    .values(
      clubs.flatMap((c) =>
        Array.from({ length: 5 }, (_, i) => ({ nick: c.slug + "-" + i })),
      ),
    )
    .returning();
  for (const game of games) {
    await db
      .insert(s.clubMembers)
      .values(
        clubs.flatMap((club, i) =>
          players
            .slice(i * 5, i * 5 + 5)
            .map((p) => ({ clubId: club.id, playerId: p.id, gameId: game.id })),
        ),
      );
    const open = await createOpen(db, org.id, {
      name: "Open de aforo " + game.short,
      gameId: game.id,
      seasonName: "Ensayo 64",
      slots: 64,
      bestOf: 1,
      registrationClosesAt: new Date(Date.now() + 86400000),
      checkinClosesAt: new Date(Date.now() + 172800000),
      startsAt: new Date(Date.now() + 259200000),
      regulation: "64 clubes, cinco titulares, eliminación simple.",
      timezone: "Europe/Madrid",
    });
    const entries = [];
    for (const club of clubs.slice(0, 63))
      entries.push(
        await registerClub(db, { tournamentId: open.id, clubId: club.id }),
      );
    const last = await Promise.allSettled(
      clubs
        .slice(63)
        .map((c) => registerClub(db, { tournamentId: open.id, clubId: c.id })),
    );
    for (const r of last) {
      if (r.status === "fulfilled") entries.push(r.value);
      else expect(r.reason.code).toBe("FULL");
    }
    expect(entries).toHaveLength(64);
    expect(await freezeRosters(db, open.id)).toBe(64);
    for (const r of entries) await checkIn(db, { registrationId: r.id });
    expect(await generateBracket(db, open.id, {at:new Date(open.checkinClosesAt.getTime()+1)})).toEqual({ rounds: 6, size: 64 });
    const rounds = await db
      .select()
      .from(s.matches)
      .where(eq(s.matches.tournamentId, open.id))
      .orderBy(asc(s.matches.round), asc(s.matches.position));
    expect(
      Array.from(
        { length: 6 },
        (_, i) => rounds.filter((m) => m.round === i + 1).length,
      ),
    ).toEqual([32, 16, 8, 4, 2, 1]);
    for (const m of rounds)
      await db.transaction((tx) =>
        applyOfficialResult(tx, {
          matchId: m.id,
          actorId: org.id,
          scoreA: 1,
          scoreB: 0,
          reason: "Acta de ensayo de capacidad",
        }),
      );
    const [closed] = await db
      .select()
      .from(s.tournaments)
      .where(eq(s.tournaments.id, open.id));
    expect(closed.status).toBe("finished");
    expect(
      await db
        .select({ id: s.matches.id })
        .from(s.matches)
        .where(
          and(
            eq(s.matches.tournamentId, open.id),
            eq(s.matches.status, "official"),
          ),
        ),
    ).toHaveLength(63);
  }
}, 120000);

it("una cuenta dentro del periodo de espera recupera el acceso al vencer el plazo", async () => {
  const email = "noa7@fase1.test";
  await db
    .update(s.users)
    .set({ loginAttempts: 12, loginWindow: new Date() })
    .where(eq(s.users.email, email));
  expect(await authenticate(db, email, "Noa71234!")).toBeNull();
  await db
    .update(s.users)
    .set({ loginWindow: new Date(Date.now() - 660000) })
    .where(eq(s.users.email, email));
  expect(await authenticate(db, email, "Noa71234!")).toBeTypeOf("number");
});
