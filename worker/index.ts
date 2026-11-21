/**
 * Worker: segundo proceso desplegable.
 * - pg-boss programa tareas periódicas (noticias programadas, inicio de partidos).
 * - Un bucle corto vacía el outbox de avisos. La entrega es idempotente.
 */
import "dotenv/config";
import { PgBoss } from "pg-boss";
import { createDb } from "../src/db";
import { dispatchOutbox } from "../src/lib/notifications";
import { publishDueNews, startDueMatches } from "../src/lib/jobs";

const url = process.env.DATABASE_URL!;
const db = createDb(url);
const boss = new PgBoss(url);
boss.on("error", (e) => console.error(JSON.stringify({ level: "error", msg: "pg-boss", err: String(e) })));
await boss.start();

const log = (msg: string, extra: Record<string, unknown> = {}) => console.log(JSON.stringify({ level: "info", msg, ...extra, at: new Date().toISOString() }));

for (const q of ["publicar-noticias", "arrancar-partidos"]) await boss.createQueue(q);
await boss.schedule("publicar-noticias", "* * * * *");
await boss.schedule("arrancar-partidos", "* * * * *");
await boss.work("publicar-noticias", async () => { const n = await publishDueNews(db); if (n) log("noticias publicadas", { n }); });
await boss.work("arrancar-partidos", async () => { const n = await startDueMatches(db); if (n) log("partidos arrancados", { n }); });

let stopping = false;
async function loop() {
  while (!stopping) {
    try { const n = await dispatchOutbox(db); if (n) log("avisos entregados", { n }); }
    catch (e) { console.error(JSON.stringify({ level: "error", msg: "outbox", err: String(e) })); }
    await new Promise((r) => setTimeout(r, 3000));
  }
}
loop();
log("worker en marcha");

for (const sig of ["SIGINT", "SIGTERM"] as const) process.on(sig, async () => { stopping = true; await boss.stop(); await db.$client.end(); process.exit(0); });
