import { setTimeout as sleep } from "node:timers/promises";
import { randomUUID } from "node:crypto";
import { sendToRoom } from "../src/lib/match-chat";
import assert from "node:assert/strict";
import { eq, and, inArray } from "drizzle-orm";
import { createDb } from "../src/db";
import * as s from "../src/db/schema";
import { sampleHost } from "../src/lib/cs2-host";
import {
  openDispute,
  resolveDispute,
  reportResult,
} from "../src/lib/competition";
import { asCaptain } from "../src/lib/captain-scope";
import { mkdirSync, appendFileSync } from "node:fs";

const url = new URL(process.env.DATABASE_URL!);
assert(
  url.hostname === "127.0.0.1" &&
    url.pathname === "/fase1_resistencia" &&
    !url.search &&
    !url.hash &&
    !process.env.CS2_SERVER_ADDRESS,
);
mkdirSync(".data", { recursive: true });
const db = createDb(url.href);
const action = process.argv[2];
const log = (row: object) => {
  const line = JSON.stringify({
    time: new Date().toISOString(),
    action,
    ...row,
  });
  console.log(line);
  appendFileSync(".data/recovery.jsonl", line + "\n");
};
try {
  const [cup] = await db
    .select()
    .from(s.tournaments)
    .where(eq(s.tournaments.slug, "champions-40-carga"));
  const rooms = await db
    .select()
    .from(s.matches)
    .where(and(eq(s.matches.tournamentId, cup.id), eq(s.matches.round, 1)))
    .orderBy(s.matches.id);
  assert.equal(rooms.length, 20);
  const host = async (id: number) =>
    (
      await db.select().from(s.serverRooms).where(eq(s.serverRooms.matchId, id))
    )[0];
  const match = async (id: number) =>
    (await db.select().from(s.matches).where(eq(s.matches.id, id)))[0];
  if (["lost", "return", "silent", "resume", "heartbeat"].includes(action)) {
    const targets =
      action === "heartbeat"
        ? rooms.filter((x) => x.status === "live")
        : [rooms[Number(process.argv[3] ?? 4)]];
    await Promise.all(
      targets.map(async (m) => {
        const h = await host(m.id);
        assert(h.demo && m.status === "live" && h.state === "ready");
        const all = [...h.teamA, ...h.teamB];
        const now = new Date();
        if (action === "silent") {
          await sampleHost(db, h.lease, [], new Date(+now - 60000), now);
          assert.equal((await host(m.id)).online.length, h.online.length);
        } else {
          const ids = action === "lost" ? all.slice(0, 9) : all;
          await sampleHost(
            db,
            h.lease,
            ids,
            now,
            now,
            h.activeMap ?? undefined,
          );
          const after = await host(m.id);
          assert.equal(after.online.length, ids.length);
          assert.equal(h.activeMap, after.activeMap);
          assert.equal((await match(m.id)).status, "live");
        }
        if (action !== "heartbeat")
          log({
            room: m.id,
            online: (await host(m.id)).online.length,
            status: (await match(m.id)).status,
            map: h.activeMap,
          });
      }),
    );
    if (action === "heartbeat") log({ count: targets.length });
  } else if (action === "cycles") {
    const active = rooms.filter((m) => m.status === "live");
    assert.equal(active.length, 17);
    const started = performance.now();
    const book = await Promise.all(
      active.map(async (m) => {
        const h = await host(m.id);
        assert(h.demo && h.state === "ready");
        return { m, h };
      }),
    );
    // 48 minutes. Drop one player, then a minute of telemetry per live host.
    for (let i = 0; i < 576; i++) {
      await sleep(Math.max(0, started + 5000 * i - performance.now()));
      await Promise.all(
        book.map(async ({ m, h }, index) => {
          const step = i - 6 - index * 30;
          const ids = [...h.teamA, ...h.teamB];
          if (step >= 6 && step < 18) {
            if (step === 17) {
              const old = await host(m.id);
              assert(old.observed && Date.now() - Number(old.observed) > 45000);
              await sampleHost(db, h.lease, [], new Date(+old.observed - 1000));
              assert.equal(+(await host(m.id)).observed!, +old.observed);
              log({ room: m.id, event: "signal lost" });
            }
            return;
          }
          if (step >= 0 && step < 4) ids.splice(index % 10, 1);
          const now = new Date();
          await sampleHost(
            db,
            h.lease,
            ids,
            now,
            now,
            h.activeMap ?? undefined,
          );
          if ([0, 4, 18].includes(step)) {
            const fresh = await host(m.id);
            assert.equal(fresh.online.length, ids.length);
            assert.equal(fresh.activeMap, h.activeMap);
            const current = await match(m.id);
            assert(
              current.status === "live" &&
                current.winnerRegId === null &&
                current.officialAt === null,
            );
            if (step === 18) {
              const [p] = await db
                .select()
                .from(s.registrationRoster)
                .where(eq(s.registrationRoster.registrationId, m.regAId!));
              const key = randomUUID();
              const send = () =>
                sendToRoom(
                  db,
                  p.playerId,
                  m.id,
                  [m.id, m.regAId, m.regBId].join("-"),
                  key,
                  "Señal recuperada · sala " +
                    m.id +
                    " · seguimos con los diez.",
                );
              await Promise.all([send(), send()]).then((result) =>
                assert.deepEqual(result, [null, null]),
              );
              assert.equal(
                (
                  await db
                    .select()
                    .from(s.matchMessages)
                    .where(eq(s.matchMessages.requestId, key))
                ).length,
                1,
              );
            }
            log({
              room: m.id,
              event:
                step === 0
                  ? "disconnect"
                  : step === 4
                    ? "rejoin"
                    : "signal restored",
              count: ids.length,
              map: fresh.activeMap,
            });
          }
        }),
      );
    }
    log({ event: "cycles complete", rooms: book.length });
  } else if (action === "review" || action === "resolve") {
    const [admin] = await db
      .select()
      .from(s.users)
      .where(eq(s.users.role, "admin"));
    const targets = rooms.slice(0, 3);
    await Promise.all(
      targets.map(async (m) => {
        const captain = async (reg: number) => {
          const [p] = await db
            .select({
              clubId: s.registrations.clubId,
              playerId: s.clubMembers.playerId,
              gameId: s.clubMembers.gameId,
            })
            .from(s.registrations)
            .innerJoin(
              s.clubMembers,
              and(
                eq(s.clubMembers.clubId, s.registrations.clubId),
                eq(s.clubMembers.gameId, cup.gameId),
                eq(s.clubMembers.role, "captain"),
              ),
            )
            .where(eq(s.registrations.id, reg));
          return p;
        };
        const a = await captain(m.regAId!),
          b = await captain(m.regBId!);
        if (action === "review") {
          assert.equal(m.status, "live");
          await asCaptain(db, a, (tx) =>
            reportResult(tx, {
              matchId: m.id,
              clubId: a.clubId,
              scoreA: 1,
              scoreB: 0,
            }),
          );
          const dispute = () =>
            asCaptain(db, b, (tx) =>
              openDispute(tx, {
                matchId: m.id,
                clubId: b.clubId,
                reason:
                  "Ensayo de recuperación. El marcador se envió invertido tras una desconexión.",
              }),
            );
          const d = await dispute();
          await assert.rejects(dispute(), /reclamación abierta/);
          assert.equal((await match(m.id)).status, "review");
          log({ room: m.id, dispute: d.id, status: "review" });
        } else {
          const [d] = await db
            .select()
            .from(s.disputes)
            .where(
              and(eq(s.disputes.matchId, m.id), eq(s.disputes.status, "open")),
            );
          const close = () =>
            resolveDispute(db, {
              disputeId: d.id,
              scoreA: 0,
              scoreB: 1,
              actorId: admin.id,
              resolution:
                "Ensayo de arbitraje. Se corrige el orden de los equipos y se confirma la victoria visitante.",
            });
          await close();
          await assert.rejects(close(), /no está abierta/);
          const final = await match(m.id);
          assert.equal(final.status, "official");
          assert.equal(final.winnerRegId, m.regBId);
          assert.equal(
            (
              await db
                .select()
                .from(s.resultHistory)
                .where(eq(s.resultHistory.matchId, m.id))
            ).length,
            1,
          );
          log({
            room: m.id,
            dispute: d.id,
            status: final.status,
            score: [final.scoreA, final.scoreB],
          });
        }
      }),
    );
  } else {
    assert.equal(action, "verify");
    const hosts = await db
      .select()
      .from(s.serverRooms)
      .where(
        inArray(
          s.serverRooms.matchId,
          rooms.map((m) => m.id),
        ),
      );
    assert.equal(hosts.length, 20);
    assert.equal(new Set(hosts.flatMap((h) => h.online)).size, 200);
    assert.equal(rooms.filter((m) => m.status === "official").length, 3);
    assert.equal(rooms.filter((m) => m.status === "live").length, 17);
    log({ official: 3, live: 17, rooms: hosts.length });
  }
} finally {
  await db.$client.end();
}
