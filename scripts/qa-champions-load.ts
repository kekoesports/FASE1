import assert from "node:assert/strict";
import { randomBytes, randomUUID } from "node:crypto";
import { mkdirSync, writeFileSync } from "node:fs";
import { and, eq, inArray } from "drizzle-orm";
import { createDb } from "../src/db";
import * as s from "../src/db/schema";
import { seed } from "./seed";
import { hashPassword } from "../src/lib/password";
import { asCaptain } from "../src/lib/captain-scope";
import {
  registerClub,
  freezeRosters,
  checkIn,
  generateBracket,
  reportResult,
  confirmProposal,
} from "../src/lib/competition";
import { prepareMatch, editionPool } from "../src/lib/room-prep";
import { reserveHost, sampleHost } from "../src/lib/cs2-host";
import { readRoom, sendToRoom } from "../src/lib/match-chat";
import { championsTable } from "../src/lib/champions";
import { recordChampionsRounds } from "../src/lib/champions-rounds";

// Run setup, check, chat, webAntes, webDespues and finish in order.
// For a saved copy of the active round use FASE1_LOAD_SNAPSHOT=1 (HTTP only).
const snapshot = process.env.FASE1_LOAD_SNAPSHOT === "1";
const url = new URL(process.env.DATABASE_URL!);
assert.equal(url.hostname, "127.0.0.1");
const soak = url.pathname === "/fase1_resistencia";
assert(soak || url.pathname === "/fase1_carga");
mkdirSync(".data", { recursive: true });
assert(!url.search && !url.hash && !process.env.CS2_SERVER_ADDRESS);
const db = createDb(url.href),
  slug = "champions-40-carga",
  base = soak
    ? "http://127.0.0.1:3140"
    : snapshot
      ? "http://127.0.0.1:3131"
      : "http://127.0.0.1:3130";
const phase = process.argv[2],
  day = 86400000;
assert(/^(setup|check|chat|web[A-Za-z0-9]*|finish)$/.test(phase));
if (snapshot) assert(phase.startsWith("web"));
const metrics: object[] = [];
async function wave<T, R>(
  label: string,
  items: T[],
  fn: (item: T, i: number) => Promise<R>,
) {
  const begin = performance.now(),
    times: number[] = [];
  const settled = await Promise.allSettled(
    items.map(async (item, i) => {
      const start = performance.now();
      try {
        return await fn(item, i);
      } finally {
        times.push(Math.round(performance.now() - start));
      }
    }),
  );
  times.sort((a, b) => a - b);
  const errors = settled.filter((x) => x.status === "rejected");
  const row = {
    label,
    n: items.length,
    errors: errors.length,
    ms: Math.round(performance.now() - begin),
    p50: times[Math.ceil(times.length * 0.5) - 1],
    p95: times[Math.ceil(times.length * 0.95) - 1],
    max: times.at(-1),
  };
  console.log(JSON.stringify(row));
  metrics.push(row);
  writeFileSync(
    ".data/load-" + phase + ".json",
    JSON.stringify(metrics, null, 2),
  );
  if (errors.length) throw errors[0].reason;
  return settled.map((r) => (r as PromiseFulfilledResult<R>).value);
}
async function setup() {
  assert.equal(
    (await db.select().from(s.games)).length,
    0,
    "Usa una base nueva",
  );
  await seed(db, { quiet: true });
  const [game] = await db
    .select()
    .from(s.games)
    .where(eq(s.games.slug, "counter-strike-2"));
  const [rules] = await db
    .select()
    .from(s.rules)
    .where(and(eq(s.rules.gameId, game.id), eq(s.rules.status, "published")));
  const now = Date.now();
  const [cup] = await db
    .insert(s.tournaments)
    .values({
      slug,
      gameId: game.id,
      name: "Champions · 40 clubes",
      format: "champions",
      status: "registration",
      slots: 40,
      bestOf: 3,
      confirmFive: true,
      rulesId: rules.id,
      points: { "1": 100, "2": 70, "3": 45 },
      registrationClosesAt: new Date(now - day),
      checkinClosesAt: new Date(now + day),
      startsAt: new Date(now + 2 * day),
    })
    .returning();
  const names = [
    "Brisa Esports",
    "KORVAX",
    "Oxygen Gaming",
    "Melilla Titans",
    "Atlas Five",
    "Pulso Ebro",
    "Faro Cobalto",
    "Costa Violeta",
    "Nexo Cierzo",
    "Acero Norte",
  ];
  const passwordHash = await hashPassword(randomBytes(24).toString("hex"));
  for (let i = 0; i < 40; i++) {
    const tag = ["BRS", "KVX", "OXY", "MT", "ATF"][i] ?? "Q" + (i + 1);
    const name =
      names[i] ??
      ["Vega", "Delta", "Cumbre", "Lince", "Arena", "Costa"][
        Math.floor((i - 10) / 5)
      ] +
        " " +
        ["Polar", "Sur", "Levante", "Norte", "Central"][i % 5];
    const [club] = await db
      .insert(s.clubs)
      .values({
        tag,
        name,
        slug:
          [
            "brisa-esports-demo",
            "korvax",
            "oxygen-gaming",
            "melilla-titans",
            "atlas-five",
          ][i] ?? "qa-" + i,
        admission: "approved",
      })
      .returning();
    const users = await db
      .insert(s.users)
      .values(
        Array.from({ length: 5 }, (_, j) => ({
          email: "qa-" + i + "-" + j + "@carga.test",
          passwordHash,
        })),
      )
      .returning();
    const roster = await db
      .insert(s.players)
      .values(
        users.map((u, j) => ({
          userId: u.id,
          nick:
            (i === 0 ? "Brisa" : tag) +
            "_" +
            ["Vela", "Faro", "Cabo", "Duna", "Proa"][j],
          mainGameId: game.id,
        })),
      )
      .returning();
    await db
      .insert(s.clubMembers)
      .values(
        roster.map((p, j) => ({
          clubId: club.id,
          playerId: p.id,
          gameId: game.id,
          role: j ? ("player" as const) : ("captain" as const),
        })),
      );
    await db
      .insert(s.sessions)
      .values(
        users.map((u) => ({
          userId: u.id,
          id: randomBytes(32).toString("hex"),
          expiresAt: new Date(now + day),
        })),
      );
    await db
      .insert(s.gameLinks)
      .values(
        roster.flatMap((p) =>
          ["steam", "twitter"].map((provider) => ({
            playerId: p.id,
            provider,
            label: "QA " + p.nick,
            subject:
              provider === "steam"
                ? String(76561198000000000n + BigInt(p.id))
                : "qa-" + p.id,
          })),
        ),
      );
    await registerClub(db, {
      tournamentId: cup.id,
      clubId: club.id,
      starterIds: roster.map((p) => p.id),
      now: new Date(now - 2 * day),
    });
  }
  await freezeRosters(db, cup.id);
}
try {
  if (phase === "setup") await setup();
  const [t] = await db
    .select()
    .from(s.tournaments)
    .where(eq(s.tournaments.slug, slug));
  const [admin] = await db
    .select()
    .from(s.users)
    .where(eq(s.users.role, "admin"));
  const people = await db
    .select({
      id: s.players.id,
      nick: s.players.nick,
      sid: s.sessions.id,
      reg: s.registrations.id,
      club: s.registrations.clubId,
      role: s.clubMembers.role,
    })
    .from(s.registrations)
    .innerJoin(
      s.registrationRoster,
      eq(s.registrationRoster.registrationId, s.registrations.id),
    )
    .innerJoin(s.players, eq(s.players.id, s.registrationRoster.playerId))
    .innerJoin(s.sessions, eq(s.sessions.userId, s.players.userId))
    .innerJoin(
      s.clubMembers,
      and(
        eq(s.clubMembers.playerId, s.players.id),
        eq(s.clubMembers.clubId, s.registrations.clubId),
        eq(s.clubMembers.gameId, t.gameId),
      ),
    )
    .where(eq(s.registrations.tournamentId, t.id))
    .orderBy(s.registrations.seed, s.players.id);
  const captains = people.filter((p) => p.role === "captain");
  assert.equal(captains.length, 40);
  assert.equal(new Set(people.map((p) => p.sid)).size, 200);
  const captain = (reg: number) => captains.find((c) => c.reg === reg)!;
  const scope = (p: (typeof people)[number]) => ({
    clubId: p.club,
    playerId: p.id,
    gameId: t.gameId,
  });
  const fixtures = () =>
    db
      .select()
      .from(s.matches)
      .where(eq(s.matches.tournamentId, t.id))
      .orderBy(s.matches.round, s.matches.position);
  type Match = Awaited<ReturnType<typeof fixtures>>[number];
  const members = (reg: number) => people.filter((p) => p.reg === reg);
  async function enter(m: Match) {
    const regs = [m.regAId!, m.regBId!];
    let version = m.version;
    for (const reg of regs)
      await prepareMatch(db, captain(reg).id, {
        id: m.id,
        reg,
        version: version++,
        op: "lineup",
        values: members(reg).map((p) => String(p.id)),
      });
    for (let j = 0; j < 6; j++) {
      const reg = regs[j % 2];
      await prepareMatch(db, captain(reg).id, {
        id: m.id,
        reg,
        version: version++,
        op: "veto",
        values: [editionPool[(m.position + j) % 7]],
      });
    }
    const host = await db.transaction((tx) =>
      reserveHost(tx, m.id, "192.0.2." + (1 + m.position) + ":27015", true),
    );
    assert(host);
    const now = new Date(Date.now() + 1);
    assert.equal(
      await sampleHost(
        db,
        host.lease,
        [...host.teamA, ...host.teamB],
        now,
        now,
        host.maps[0],
      ),
      "ready",
    );
  }
  async function finish(m: Match) {
    const a = captain(m.regAId!),
      b = captain(m.regBId!);
    const winA = (m.position + m.round) % 3 !== 0,
      max = Math.ceil(m.bestOf / 2);
    const result = await asCaptain(db, scope(a), (tx) =>
      reportResult(tx, {
        matchId: m.id,
        clubId: a.club,
        scoreA: winA ? max : 0,
        scoreB: winA ? 0 : max,
      }),
    );
    assert("proposalId" in result && result.proposalId);
    const proposalId = result.proposalId;
    await asCaptain(db, scope(b), (tx) =>
      confirmProposal(tx, { proposalId, clubId: b.club }),
    );
    if (m.stage === "league")
      await recordChampionsRounds(
        db,
        m.id,
        winA ? 13 : 8,
        winA ? 8 : 13,
        admin.id,
        t.id,
      );
  }
  if (phase === "check") {
    const confirm = (p: (typeof people)[number]) =>
      asCaptain(db, scope(p), (tx) => checkIn(tx, { registrationId: p.reg }));
    const checks = await wave("Check-in", captains, confirm);
    const repeated = await wave("Check-in repetido", captains, confirm);
    assert.deepEqual(
      checks.map((r) => r.checkedInAt),
      repeated.map((r) => r.checkedInAt),
    );
    await generateBracket(db, t.id, { at: new Date(+t.checkinClosesAt + 1) });
    const all = await fixtures();
    assert.equal(all.length, 103);
    await wave("Quintetos, vetos y conexiones", all.slice(0, 20), enter);
  }
  const all = await fixtures(),
    first = all.filter((m) => m.round === 1);
  const clients = people.map((p) => ({
    ...p,
    room: first.find((m) => m.regAId === p.reg || m.regBId === p.reg)!,
  }));
  if (phase === "chat") {
    const hosts = await db
      .select()
      .from(s.serverRooms)
      .where(
        inArray(
          s.serverRooms.matchId,
          first.map((m) => m.id),
        ),
      );
    assert.equal(new Set(hosts.map((h) => h.address)).size, 20);
    assert.equal(new Set(hosts.flatMap((h) => h.online)).size, 200);
    const posts = clients.map((p) => ({ ...p, request: randomUUID() }));
    const send = async (p: (typeof posts)[number]) => {
      const m = p.room;
      assert.equal(
        await sendToRoom(
          db,
          p.id,
          m.id,
          [m.id, m.regAId, m.regBId].join("-"),
          p.request,
          "Sala " + m.id + " · " + p.nick + " listo",
        ),
        null,
      );
    };
    await wave("Mensajes", posts, send);
    await wave("Reenvío mismo identificador", posts, send);
    await wave("Lecturas de chat", clients, async (p) => {
      const room = await readRoom(db, p.id, p.room.id);
      assert.equal(room?.messages.length, 10);
      assert(
        room.messages.every((x) =>
          x.body.startsWith("Sala " + p.room.id + " · "),
        ),
      );
      assert.equal(
        await readRoom(db, p.id, first[(p.room.position + 1) % 20].id),
        null,
      );
    });
  }
  if (phase.startsWith("web")) {
    const fetchRoom = async (p: (typeof clients)[number]) => {
      const r = await fetch(base + "/partidos/" + p.room.id, {
        headers: { cookie: "sid=" + p.sid },
        redirect: "error",
        signal: AbortSignal.timeout(60000),
      });
      assert.equal(r.status, 200);
      const html = await r.text();
      assert(
        html.includes("Sala " + p.room.id + " · " + p.nick + " listo") &&
          html.includes('id="chat"'),
      );
    };
    if (phase === "webMinute") {
      const start = performance.now();
      const timed = async (
        label: string,
        interval: number,
        task: typeof fetchRoom,
      ) => {
        const times: number[] = [];
        const calls = Array.from(
          { length: (60000 / interval) * clients.length },
          async (_, i) => {
            const target = start + (i * interval) / clients.length;
            await new Promise((resolve) =>
              setTimeout(resolve, Math.max(0, target - performance.now())),
            );
            try {
              await task(clients[i % clients.length]);
            } finally {
              times.push(Math.round(performance.now() - target));
            }
          },
        );
        const outcomes = await Promise.allSettled(calls);
        const failures = outcomes.filter((x) => x.status === "rejected");
        times.sort((a, b) => a - b);
        const row = {
          label,
          n: times.length,
          errors: failures.length,
          ms: Math.round(performance.now() - start),
          p50: times[times.length / 2 - 1],
          p95: times[times.length * 0.95 - 1],
          max: times.at(-1),
        };
        metrics.push(row);
        console.log(JSON.stringify(row));
        writeFileSync(
          ".data/load-" + phase + ".json",
          JSON.stringify(metrics, null, 2),
        );
        if (failures.length) throw failures[0].reason;
      };
      await Promise.all([
        timed("HTTP sala", 6000, fetchRoom),
        timed("Chat servicio", 4000, async (p) => {
          const data = await readRoom(db, p.id, p.room.id);
          assert.equal(data?.messages.length, 10);
        }),
      ]);
    } else {
      await fetchRoom(clients[0]);
      for (let i = 0; i < 3; i++)
        await wave("HTTP 200 sesiones " + (i + 1), clients, fetchRoom);
      for (let i = 0; i < 3; i++) {
        const start = performance.now();
        const durations = await Promise.all(
          clients.map(async (p, index) => {
            await new Promise((resolve) => setTimeout(resolve, index * 30));
            const began = performance.now();
            await fetchRoom(p);
            return Math.round(performance.now() - began);
          }),
        );
        durations.sort((a, b) => a - b);
        const row = {
          label: "HTTP escalonado " + (i + 1),
          n: 200,
          errors: 0,
          ms: Math.round(performance.now() - start),
          p50: durations[99],
          p95: durations[189],
          max: durations.at(-1),
        };
        metrics.push(row);
        console.log(JSON.stringify(row));
        writeFileSync(
          ".data/load-" + phase + ".json",
          JSON.stringify(metrics, null, 2),
        );
      }
    }
  }
  if (phase === "finish") {
    for (let n = 1; n <= 9; n++) {
      const round = (await fixtures()).filter(
        (m) => m.round === n && !m.officialAt,
      );
      if (!round.length) continue;
      const due = round.filter((m) => m.status === "scheduled");
      if (due.length) await wave("Preparar J" + n, due, enter);
      await wave("Resultados J" + n, round, finish);
    }
    const final = await fixtures();
    assert.equal(final.length, 103);
    assert(final.every((m) => m.officialAt && m.status === "official"));
    const table = championsTable(
      final,
      captains.map((c) => c.reg),
    );
    assert(
      table.every(
        (x) => x.wins + x.losses === 4 && new Set(x.opponents).size === 4,
      ),
    );
    const history = await db
      .select()
      .from(s.resultHistory)
      .where(
        inArray(
          s.resultHistory.matchId,
          final.map((m) => m.id),
        ),
      );
    assert.equal(history.length, 103);
    assert.equal(new Set(history.map((h) => h.matchId)).size, 103);
    console.log(
      "Final",
      final.at(-1)?.id,
      "ganador",
      captain(final.at(-1)!.winnerRegId!).nick,
    );
  }
  console.log("Torneo", t.id, "sala Brisa", clients[0].room?.id);
} finally {
  await db.$client.end();
}
