import { randomUUID } from "node:crypto";
import { and, eq, inArray, lte, sql } from "drizzle-orm";
import type { DB } from "@/db";
import {
  matches,
  tournaments,
  games,
  serverRooms,
  gameLinks,
  tickets,
} from "@/db/schema";
import { applyOfficialResult } from "./competition";
import { notifyMatchStart } from "./notifications";
import { confirmed, validPrep, vetoOrder } from "./room-prep";
type Tx = Parameters<Parameters<DB["transaction"]>[0]>[0];
type Room = typeof serverRooms.$inferSelect;
export const mapCode = (s: string) =>
  "de_" + (s === "Dust II" ? "dust2" : s.toLowerCase());
export { hostEnabled } from "./cs2-config";
export function attendance(room: Room, online: string[], observed: Date) {
  const present = new Set(online),
    a = room.teamA.filter((id) => present.has(id)).length,
    b = room.teamB.filter((id) => present.has(id)).length;
  if (
    room.teamA.length !== 5 ||
    room.teamB.length !== 5 ||
    new Set([...room.teamA, ...room.teamB]).size !== 10
  )
    return "review";
  if (
    room.observed &&
    +observed - +room.observed > 45000 &&
    !(a === 5 && b === 5)
  )
    return "review";
  if (
    +observed >= +room.deadline &&
    (!room.observed ||
      +observed - +room.observed > 45000 ||
      +observed - +room.deadline > 45000)
  )
    return "review";
  if (a === 5 && b === 5) return "ready";
  if (+observed < +room.deadline) return "joining";
  return a === 5 ? "forfeit_b" : b === 5 ? "forfeit_a" : "review";
}
export async function reserveHost(
  tx: Tx,
  id: number,
  address: string,
  demo: boolean,
  now = new Date(),
) {
  const [m] = await tx
    .select()
    .from(matches)
    .where(eq(matches.id, id))
    .for("update");
  if (
    !m ||
    m.status !== "scheduled" ||
    m.heldForBroadcast ||
    !confirmed(m) ||
    (!demo && (!m.scheduledAt || m.scheduledAt > now))
  )
    return;
  const p = validPrep(m)!,
    order = vetoOrder(m).map((v) => mapCode(v.name));
  if (!order.length) return;
  const ids = [...p.lineups![p.a], ...p.lineups![p.b]];
  const [edition] = await tx
    .select({ slug: games.slug })
    .from(tournaments)
    .innerJoin(games, eq(tournaments.gameId, games.id))
    .where(eq(tournaments.id, m.tournamentId));
  if (edition.slug !== "counter-strike-2") return;
  const links = demo
    ? []
    : await tx
        .select()
        .from(gameLinks)
        .where(
          and(
            inArray(gameLinks.playerId, ids),
            eq(gameLinks.provider, "steam"),
          ),
        );
  const steam = ids.map((id) =>
    demo
      ? String(76561198000000000n + BigInt(id))
      : (links.find((l) => l.playerId === id)?.subject ?? ""),
  );
  if (steam.some((id) => !/^\d{17}$/.test(id)) || new Set(steam).size !== 10)
    return;
  return (
    await tx
      .insert(serverRooms)
      .values({
        matchId: id,
        lease: randomUUID(),
        address,
        demo,
        state: demo ? "joining" : "loading",
        maps: order,
        teamA: steam.slice(0, 5),
        teamB: steam.slice(5),
        deadline: new Date(+now + 900000),
        observed: demo ? now : null,
      })
      .onConflictDoNothing()
      .returning()
  )[0];
}
export async function claimHost(db: DB, address: string) {
  return db.transaction(async (tx) => {
    await tx.execute(
      sql`select pg_advisory_xact_lock(hashtext(${"cs2:" + address}))`,
    );
    const [active] = await tx
      .select({ r: serverRooms, m: matches })
      .from(serverRooms)
      .innerJoin(matches, eq(matches.id, serverRooms.matchId))
      .where(
        and(
          eq(serverRooms.address, address),
          eq(serverRooms.demo, false),
          sql`${matches.status} <> 'official'`,
        ),
      )
      .orderBy(serverRooms.matchId);
    if (active) return active.r;
    const due = await tx
      .select({ id: matches.id })
      .from(matches)
      .innerJoin(tournaments, eq(tournaments.id, matches.tournamentId))
      .innerJoin(games, eq(games.id, tournaments.gameId))
      .where(
        and(
          eq(games.slug, "counter-strike-2"),
          eq(tournaments.confirmFive, true),
          eq(matches.status, "scheduled"),
          lte(matches.scheduledAt, new Date()),
        ),
      )
      .orderBy(matches.scheduledAt);
    for (const m of due) {
      const host = await reserveHost(tx, m.id, address, false);
      if (host) return host;
    }
  });
}
export async function sampleHost(
  db: DB,
  lease: string,
  ids: string[],
  observed: Date,
  now = new Date(),
  map?: string,
) {
  return db.transaction(async (tx) => {
    const [ref] = await tx
      .select()
      .from(serverRooms)
      .where(eq(serverRooms.lease, lease));
    if (!ref) return "unknown";
    const [m] = await tx
      .select()
      .from(matches)
      .where(eq(matches.id, ref.matchId))
      .for("update");
    const [r] = await tx
      .select()
      .from(serverRooms)
      .where(eq(serverRooms.lease, lease))
      .for("update");
    if (
      r.state === "ready" &&
      m.status === "live" &&
      +observed <= +now + 2000 &&
      +observed >= +now - 15000 &&
      (!r.observed || observed > r.observed)
    ) {
      await tx
        .update(serverRooms)
        .set({
          online: [...new Set(ids)].filter(
            (id) => r.teamA.includes(id) || r.teamB.includes(id),
          ),
          observed,
          activeMap: map && r.maps.includes(map) ? map : r.activeMap,
        })
        .where(eq(serverRooms.lease, lease));
      return r.state;
    }
    if (
      !["joining", "loading"].includes(r.state) ||
      m.status !== "scheduled" ||
      m.heldForBroadcast
    )
      return r.state;
    if (
      +observed > +now + 2000 ||
      +observed < +now - 15000 ||
      (r.observed && observed <= r.observed)
    )
      return "stale";
    const online = [...new Set(ids)].filter(
      (id) => r.teamA.includes(id) || r.teamB.includes(id),
    );
    const deadline =
      r.state === "loading" ? new Date(+now + 900000) : r.deadline;
    const state = attendance({ ...r, deadline }, online, observed);
    await tx
      .update(serverRooms)
      .set({
        online,
        observed,
        deadline,
        state,
        activeMap: map && r.maps.includes(map) ? map : r.maps[0],
      })
      .where(eq(serverRooms.lease, lease));
    if (state === "ready") {
      await tx
        .update(matches)
        .set({ status: "live", version: m.version + 1 })
        .where(eq(matches.id, m.id));
      await notifyMatchStart(tx,m);
    }
    if (state === "forfeit_a" || state === "forfeit_b") {
      const win = Math.floor(m.bestOf / 2) + 1;
      await applyOfficialResult(tx, {
        matchId: m.id,
        scoreA: state === "forfeit_a" ? 0 : win,
        scoreB: state === "forfeit_b" ? 0 : win,
        reason:
          "Incomparecencia CS2 · presencia verificada al cierre de 15 minutos (" +
          online.length +
          "/10)",
      });
    }
    if (state === "review") {
      await tx
        .insert(tickets)
        .values({
          matchId: m.id,
          regA: m.regAId,
          regB: m.regBId,
          subject: "Revisar asistencia al servidor CS2 · encuentro " + m.id,
          category: "partido",
          urgent: true,
          requestKey: "host-review-" + r.lease,
        })
        .onConflictDoNothing();
    }
    return state;
  });
}
export function matchConfig(r: Room) {
  return {
    matchid: r.matchId,
    num_maps: r.maps.length,
    maplist: r.maps,
    skip_veto: true,
    players_per_team: 5,
    min_players_to_ready: 5,
    team1: { name: "Local", players: r.teamA },
    team2: { name: "Visitante", players: r.teamB },
    cvars: {
      hostname: "FASE1-" + r.lease,
      matchzy_minimum_ready_required: "10",
      matchzy_time_to_start: "0",
    },
  };
}

export async function expireHosts(db: DB, now = new Date()) {
  const expired = await db
    .select({ id: serverRooms.matchId })
    .from(serverRooms)
    .where(
      and(
        inArray(serverRooms.state, ["loading", "joining"]),
        eq(serverRooms.demo, false),
        lte(serverRooms.deadline, new Date(+now - 45000)),
      ),
    );
  for (const row of expired)
    await db.transaction(async (tx) => {
      const [m] = await tx
        .select()
        .from(matches)
        .where(eq(matches.id, row.id))
        .for("update");
      const [r] = await tx
        .update(serverRooms)
        .set({ state: "review" })
        .where(
          and(
            eq(serverRooms.matchId, m.id),
            inArray(serverRooms.state, ["loading", "joining"]),
            lte(serverRooms.deadline, new Date(+now - 45000)),
          ),
        )
        .returning();
      if (r && m.status === "scheduled")
        await tx
          .insert(tickets)
          .values({
            matchId: m.id,
            regA: m.regAId,
            regB: m.regBId,
            subject: "Telemetría CS2 interrumpida · encuentro " + m.id,
            category: "partido",
            urgent: true,
            requestKey: "host-review-" + r.lease,
          })
          .onConflictDoNothing();
    });
}
