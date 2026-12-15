import { runtimeDatabase } from "../src/lib/runtime-db";
import { monitor } from "../src/lib/operations";
import { backup } from "./backup";
import {escalatePendingResults} from "../src/lib/jobs";
import {patchNotes} from "../src/db/schema";
import {syncChannels} from "../src/lib/live-channels";
import {deliverClubMail} from "../src/lib/club-mail";
import {syncPatches} from "../src/lib/patches";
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

const url = runtimeDatabase(process.env, true);
const db = createDb(url);
const boss = new PgBoss(url);
boss.on("error", (e) => console.error(JSON.stringify({ level: "error", msg: "pg-boss", err: String(e) })));
await boss.start();

const log = (msg: string, extra: Record<string, unknown> = {}) => console.log(JSON.stringify({ level: "info", msg, ...extra, at: new Date().toISOString() }));

async function schedule(name:string, cron:string, job:()=>Promise<unknown>) {
  await boss.createQueue(name);
  await boss.schedule(name, cron);
  await boss.work(name, async () => { await monitor(db,name,job); });
}
await schedule("publicar-noticias", "* * * * *", () => publishDueNews(db));
await schedule("arrancar-partidos", "* * * * *", async () => {
  await escalatePendingResults(db);
  await startDueMatches(db);
});
await schedule("directos", "*/2 * * * *", () => syncChannels(db));
await schedule("parches", "11 */6 * * *", async () => {
  const results = await syncPatches(db);
  if (results.some(result => result.startsWith("Pendiente "))) throw Error("Faltan fuentes de parches.");
});
await schedule("contactos-club", "* * * * *", () => deliverClubMail(db));
const dir = process.env.FASE1_BACKUP_DIR;
if (dir) await schedule("backup", "15 3 * * *", () => backup(url,dir));
if((await db.select({at:patchNotes.checkedAt}).from(patchNotes)).filter(p=>Date.now()-p.at.getTime()<6*3600000).length<3)await boss.send("parches",{}, {singletonKey:"inicial"});
let stopping = false;
async function loop() {
  while (!stopping) {
    try {
      const n = await monitor(db,"worker",() => dispatchOutbox(db, {limit:5}));
      if (n) log("avisos entregados", { n });
      if (n === 5) continue;
    }
    catch (e) { console.error(JSON.stringify({ level: "error", msg: "outbox", err: String(e) })); }
    await new Promise((r) => setTimeout(r, 3000));
  }
}
loop();
log("worker en marcha");

for (const sig of ["SIGINT", "SIGTERM"] as const) process.on(sig, async () => { stopping = true; await boss.stop(); await db.$client.end(); process.exit(0); });
