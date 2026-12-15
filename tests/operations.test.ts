import { afterAll, beforeAll, expect, it } from "vitest";
import { eq, sql } from "drizzle-orm";
import { freshDb } from "./helpers";
import type { DB } from "@/db";
import { auditLog, notifications, outbox, players, systemTasks, users } from "@/db/schema";
import { dispatchOutbox } from "@/lib/notifications";
import { monitor, operations, recordTask, retryNotice } from "@/lib/operations";
import { runtimeDatabase } from "@/lib/runtime-db";

let db: DB;
beforeAll(async () => { db = await freshDb(); });
afterAll(async () => { await db?.$client.end(); });

it("requiere PostgreSQL y aísla las demos", () => {
  const env = {NODE_ENV:"production", DATABASE_URL:"pglite:./.data/creator-cup"} as const;
  expect(() => runtimeDatabase({NODE_ENV:"production"})).toThrow();
  expect(() => runtimeDatabase(env)).toThrow();
  expect(runtimeDatabase({...env,FASE1_DEMO:"1"})).toBe(env.DATABASE_URL);
  expect(() => runtimeDatabase({...env,FASE1_DEMO:"1"},true)).toThrow();
  expect(() => runtimeDatabase({...env,DATABASE_URL:"postgres://localhost/fase1",FASE1_CREATOR_DEMO:"1"})).toThrow();
});

it("detecta latido caducado y conserva la última ejecución correcta", async () => {
  expect((await operations(db)).worker).toBe(false);
  await recordTask(db,"worker");
  expect((await operations(db)).worker).toBe(true);
  await db.update(systemTasks).set({succeededAt:new Date(0)}).where(eq(systemTasks.name,"worker"));
  expect((await operations(db)).worker).toBe(false);
  await recordTask(db,"backup");
  await expect(monitor(db,"backup",async()=>{throw Error("fallo");})).rejects.toThrow();
  const state = await operations(db);
  expect(state.backup).toBe(false);
  expect(state.task("backup")?.succeededAt).toBeTruthy();
});

it("reserva, aplaza, agota, autoriza, audita y entrega una vez con dos consumidores", async () => {
  const [admin] = await db.select().from(users).where(eq(users.role,"admin"));
  const [player] = await db.select().from(players);
  const [staff] = await db.select().from(users).where(eq(users.role,"staff"));
  const [ev] = await db.insert(outbox).values({kind:"checkin_closed_early",payload:{playerId:-1,title:"QA",body:"QA"},attempts:8,dedupeKey:"infra-qa"}).returning();
  const read = async () => (await db.select().from(outbox).where(eq(outbox.id,ev.id)))[0];
  await dispatchOutbox(db);
  expect((await read()).attempts).toBe(9);
  expect((await read()).availableAt.getTime()).toBeGreaterThan(Date.now());
  await db.update(outbox).set({availableAt:sql`now()`}).where(eq(outbox.id,ev.id));
  await dispatchOutbox(db);
  expect((await operations(db)).queue.exhausted).toBe(1);
  await expect(retryNotice(db,staff.id,ev.id)).rejects.toThrow();
  await db.update(outbox).set({payload:{playerId:player.id,title:"QA",body:"QA"}}).where(eq(outbox.id,ev.id));
  expect((await Promise.all([retryNotice(db,admin.id,ev.id),retryNotice(db,admin.id,ev.id)])).filter(Boolean)).toHaveLength(1);
  await Promise.all([dispatchOutbox(db),dispatchOutbox(db)]);
  expect((await read()).attempts).toBe(1);
  expect((await read()).sentAt).toBeTruthy();
  expect(await retryNotice(db,admin.id,ev.id)).toBe(false);
  expect(await db.select().from(notifications).where(eq(notifications.dedupeKey,ev.dedupeKey))).toHaveLength(1);
  expect(await db.select().from(auditLog).where(eq(auditLog.action,"outbox.retry"))).toHaveLength(1);
});
