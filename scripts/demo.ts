/**
 * Demo local en un solo paso: crea la base integrada si no existe,
 * la llena con datos de ejemplo y arranca la web en http://localhost:3000.
 */
import { existsSync } from "node:fs";
import { spawn } from "node:child_process";
import { createDb } from "../src/db";
import { runMigrations } from "./migrate";
import { seed } from "./seed";

const DIR = "./.data/fase1-demo";
process.env.DATABASE_URL = `pglite:${DIR}`;
process.env.FASE1_DEMO = "1";

const firstStart = !existsSync(DIR);
{
  console.log("Preparando la base de datos de demostración (solo la primera vez, tarda unos segundos)…");
  const db = createDb(process.env.DATABASE_URL);
  await runMigrations(db);
  if (firstStart) await seed(db, { quiet: true });
  await db.$client.end();
}
console.log("\nAbre http://localhost:3000 en el navegador.");
console.log("Acceso al panel: admin@fase1.test / Admin1234!   (para parar: Ctrl+C)\n");

const isWin = process.platform === "win32";
const child = spawn(isWin ? "npx.cmd" : "npx", ["next", "dev", "-H", "127.0.0.1", "-p", "3000"], { stdio: "inherit", env: process.env, shell: isWin });
setTimeout(() => {
  const open = isWin ? ["cmd", ["/c", "start", "", "http://localhost:3000"]] : process.platform === "darwin" ? ["open", ["http://localhost:3000"]] : ["xdg-open", ["http://localhost:3000"]];
  try { spawn(open[0] as string, open[1] as string[], { stdio: "ignore", detached: true }).on("error", () => {}); } catch {}
}, 8000);
child.on("exit", (code) => process.exit(code ?? 0));
