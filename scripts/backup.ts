import "dotenv/config";
import { createDb } from "../src/db";
import { runtimeDatabase } from "../src/lib/runtime-db";
import { monitor } from "../src/lib/operations";
import { backup } from "../worker/backup";

const url = runtimeDatabase(process.env, true);
const db = createDb(url);
try {
  await monitor(db, "backup", () => backup(url, process.env.FASE1_BACKUP_DIR ?? ""));
  console.log("Copia creada e índice leído.");
} finally {
  await db.$client.end();
}
