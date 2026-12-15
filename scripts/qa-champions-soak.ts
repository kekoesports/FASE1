import assert from "node:assert/strict";
import { appendFileSync, mkdirSync } from "node:fs";
import { setTimeout as sleep } from "node:timers/promises";
import { and, eq, inArray } from "drizzle-orm";
import { createDb } from "../src/db";
import * as s from "../src/db/schema";
import { readRoom } from "../src/lib/match-chat";

const url = new URL(process.env.DATABASE_URL!);
assert(
  url.hostname === "127.0.0.1" &&
    url.pathname === "/fase1_resistencia" &&
    !url.search &&
    !url.hash &&
    !process.env.CS2_SERVER_ADDRESS,
);
const db = createDb(url.href);
const base = "http://127.0.0.1:3140";
mkdirSync(".data", { recursive: true });
const log = (data: object) => {
  const line = JSON.stringify({ time: new Date().toISOString(), ...data });
  appendFileSync(".data/soak.jsonl", line + "\n");
  console.log(line);
};
try {
  const [cup] = await db
    .select()
    .from(s.tournaments)
    .where(eq(s.tournaments.slug, "champions-40-carga"));
  const rooms = await db
    .select()
    .from(s.matches)
    .where(and(eq(s.matches.tournamentId, cup.id), eq(s.matches.round, 1)));
  assert.equal(rooms.length, 20);
  const clients = (
    await db
      .select({
        id: s.players.id,
        nick: s.players.nick,
        sid: s.sessions.id,
        reg: s.registrationRoster.registrationId,
      })
      .from(s.registrationRoster)
      .innerJoin(s.players, eq(s.players.id, s.registrationRoster.playerId))
      .innerJoin(s.sessions, eq(s.sessions.userId, s.players.userId))
      .where(
        inArray(
          s.registrationRoster.registrationId,
          rooms.flatMap((m) => [m.regAId!, m.regBId!]),
        ),
      )
      .orderBy(s.players.id)
  ).map((p) => ({
    ...p,
    room: rooms.find((m) => m.regAId === p.reg || m.regBId === p.reg)!.id,
  }));
  assert.equal(new Set(clients.map((p) => p.sid)).size, 200);
  assert.equal(clients.length, 200);
  type Client = (typeof clients)[number];
  const http = async (p: Client) => {
    const r = await fetch(base + "/partidos/" + p.room, {
      headers: { cookie: "sid=" + p.sid },
      redirect: "error",
      signal: AbortSignal.timeout(8000),
    });
    assert.equal(r.status, 200);
    const html = await r.text();
    assert(
      html.includes('id="chat"') &&
        html.includes("Sala " + p.room + " · " + p.nick + " listo"),
    );
  };
  const chat = async (p: Client) => {
    const data = await readRoom(db, p.id, p.room);
    assert(
      data?.messages.some(
        (m) => m.body === "Sala " + p.room + " · " + p.nick + " listo",
      ),
    );
  };
  await http(clients[0]);
  await chat(clients[0]);
  const start = performance.now();
  log({ event: "start", players: clients.length, rooms: rooms.length });
  const run = async (label: string, interval: number, task: typeof http) => {
    let errors = 0,
      recovered = 0;
    const total: number[] = [];
    for (let minute = 1; minute <= 60; minute++) {
      const times: number[] = [];
      const prev = errors,
        oldRecovered = recovered;
      await Promise.all(
        clients.map(async (p, index) => {
          for (let i = 0; i < 60000 / interval; i++) {
            const due =
              start +
              (minute - 1) * 60000 +
              i * interval +
              (index * interval) / clients.length;
            await sleep(Math.max(0, due - performance.now()));
            try {
              await task(p);
              times.push(Math.round(performance.now() - due));
            } catch (e) {
              errors++;
              if (errors - prev <= 3)
                log({
                  event: "error",
                  minute,
                  label,
                  room: p.room,
                  kind: (e as Error).name,
                });
              await sleep(500 + index * 4);
              try {
                await task(p);
                recovered++;
              } catch {}
            }
          }
        }),
      );
      total.push(...times);
      times.sort((a, b) => a - b);
      log({
        label,
        minute,
        ok: times.length,
        errors: errors - prev,
        recovered: recovered - oldRecovered,
        p95: times[Math.ceil(times.length * 0.95) - 1],
        max: times.at(-1),
        elapsed: Math.round(performance.now() - start),
      });
    }
    total.sort((a, b) => a - b);
    log({
      event: "summary",
      label,
      ok: total.length,
      errors,
      recovered,
      p95: total[Math.ceil(total.length * 0.95) - 1],
      max: total.at(-1),
    });
    if (errors !== recovered) process.exitCode = 1;
  };
  await Promise.all([run("HTTP", 6000, http), run("chat", 4000, chat)]);
  await sleep(Math.max(0, 3600000 - (performance.now() - start)));
  log({ event: "end", elapsed: Math.round(performance.now() - start) });
} finally {
  await db.$client.end();
}
