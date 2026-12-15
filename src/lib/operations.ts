import { and, eq, gte, isNull, sql } from "drizzle-orm";
import type { DB } from "../db";
import { auditLog, outbox, systemTasks, users } from "../db/schema";

export const schedules = {
  "publicar-noticias": ["Noticias programadas", 180],
  "arrancar-partidos": ["Partidos y reclamaciones", 180],
  "directos": ["Canales en directo", 300],
  "parches": ["Parches de juegos", 7 * 3600],
  "contactos-club": ["Contacto con clubes", 180],
} as const;

export async function recordTask(db: DB, name: string, failed = false) {
  const values = { checkedAt: sql`now()`, failed, succeededAt: failed ? undefined : sql`now()` };
  await db.insert(systemTasks).values({ name, ...values })
    .onConflictDoUpdate({ target: systemTasks.name, set: values });
}

export async function monitor<T>(db: DB, name: string, job: () => Promise<T>) {
  try {
    const result = await job();
    await recordTask(db, name);
    return result;
  } catch (error) {
    await recordTask(db, name, true);
    throw error;
  }
}

export async function operations(db: DB) {
  const [tasks, [queue]] = await Promise.all([
    db.select().from(systemTasks),
    db.select({
      pending: sql<number>`count(*) filter (where attempts < 10)::int`,
      exhausted: sql<number>`count(*) filter (where attempts >= 10)::int`,
      oldest: sql<number>`coalesce(extract(epoch from now() - min(created_at) filter (where attempts < 10)), 0)::int`,
    }).from(outbox).where(isNull(outbox.sentAt)),
  ]);
  const task = (name: string) => tasks.find(t => t.name === name);
  const recent = (name: string, seconds: number) => {
    const row = task(name);
    return !!row?.succeededAt && !row.failed && Date.now() - row.succeededAt.getTime() < seconds * 1000;
  };
  const worker = recent("worker", 90);
  const backup = recent("backup", 26 * 3600);
  const jobs = Object.entries(schedules).map(([key,[label,limit]]) => ({
    key, label, row: task(key), ok: recent(key,limit),
  }));
  return { worker, backup, jobs, task, queue,
    degraded: !worker || queue.exhausted > 0 || queue.oldest > 120 || jobs.some(j => !j.ok) || !backup };
}

export async function retryNotice(db: DB, actorId: number, id: number) {
  return db.transaction(async tx => {
    const [admin] = await tx.select({id: users.id}).from(users)
      .where(and(eq(users.id, actorId), eq(users.role,"admin"))).for("share");
    if (!admin) throw Error("Solo ADMIN puede reintentar avisos.");
    const [row] = await tx.update(outbox).set({attempts: 0, availableAt: sql`now()`, leaseToken: null, lastError: null})
      .where(and(eq(outbox.id,id), isNull(outbox.sentAt), gte(outbox.attempts,10)))
      .returning({id:outbox.id});
    if (!row) return false;
    await tx.insert(auditLog).values({actorId, entity:"outbox", entityId:id, action:"outbox.retry"});
    return true;
  });
}
