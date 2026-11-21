import "dotenv/config";
import { spawn, spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { createRequire } from "node:module";
import { createConnection } from "node:net";
const require = createRequire(import.meta.url);
if (!process.env.DATABASE_URL)
  throw new Error("Configura DATABASE_URL en .env antes de iniciar el piloto.");
const url = new URL(process.env.DATABASE_URL);
function listening(port: number, host: string) {
  return new Promise<boolean>((done) => {
    const s = createConnection({ port, host });
    s.setTimeout(1500);
    const finish = (ready: boolean) => {
      s.destroy();
      done(ready);
    };
    s.once("connect", () => finish(true));
    s.once("error", () => finish(false));
    s.once("timeout", () => finish(false));
  });
}
if (
  process.platform === "win32" &&
  url.hostname === "127.0.0.1" &&
  url.port === "55492" &&
  existsSync(".data/pg/PG_VERSION") &&
  !(await listening(55492, "127.0.0.1"))
) {
  const pg = resolve(
    process.env.ProgramFiles ?? "C:/Program Files",
    "PostgreSQL/16/bin/pg_ctl.exe",
  );
  if (
    spawnSync(
      pg,
      [
        "-D",
        ".data/pg",
        "-l",
        ".data/postgres.log",
        "-o",
        "-h 127.0.0.1 -p 55492",
        "-w",
        "start",
      ],
      { stdio: "inherit" },
    ).status !== 0
  )
    throw new Error("No se pudo iniciar PostgreSQL local.");
}
if (await listening(3000, "127.0.0.1")) {
  console.log(
    "El puerto 3000 está ocupado. Si FASE1 ya está abierta, visita http://localhost:3000",
  );
} else {
  const next = require.resolve("next/dist/bin/next");
  if (
    !existsSync(".next/BUILD_ID") &&
    spawnSync(process.execPath, [next, "build"], { stdio: "inherit" })
      .status !== 0
  )
    process.exit(1);
  const web = spawn(
    process.execPath,
    [next, "start", "-H", "127.0.0.1", "-p", "3000"],
    { stdio: "inherit" },
  );
  const worker = spawn(
    process.execPath,
    ["--import", "tsx", "worker/index.ts"],
    { stdio: "inherit" },
  );
  let stopping = false;
  const stop = (code: number) => {
    if (stopping) return;
    stopping = true;
    web.kill();
    worker.kill();
    process.exitCode = code;
  };
  web.on("exit", (code) => stop(code ?? 0));
  worker.on("exit", (code) => stop(code ?? 0));
  process.on("SIGINT", () => stop(0));
  process.on("SIGTERM", () => stop(0));
}
