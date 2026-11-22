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
await boss.work("arrancar-partidos", async () => { await escalatePendingResults(db); const n = await startDueMatches(db); if (n) log("partidos arrancados", { n }); });

await boss.createQueue("directos");await boss.schedule("directos","*/2 * * * *");await boss.work("directos",async()=>{await syncChannels(db)});
await boss.createQueue("parches");await boss.schedule("parches","11 */6 * * *");await boss.work("parches",async()=>{log("Fuentes de parches",{resultados:await syncPatches(db)})});
if((await db.select({at:patchNotes.checkedAt}).from(patchNotes)).filter(p=>Date.now()-p.at.getTime()<6*3600000).length<3)await boss.send("parches",{}, {singletonKey:"inicial"});
await boss.createQueue("contactos-club");await boss.schedule("contactos-club","* * * * *");await boss.work("contactos-club",async()=>{await deliverClubMail(db)});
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
