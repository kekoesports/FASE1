import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { randomUUID } from "node:crypto";
import { stat, rename, rm } from "node:fs/promises";
import { isAbsolute, join } from "node:path";

const run = promisify(execFile);

// Use a private, encrypted mount. Retention and replication belong to the storage provider.
export async function backup(url: string, dir: string) {
  if (!isAbsolute(dir)) throw Error("La ruta de copias debe ser absoluta.");
  if (!(await stat(dir)).isDirectory()) throw Error("Falta el destino de copias.");
  const target = join(dir, "fase1-" + new Date().toISOString().replace(/:/g,"-") + "-" + randomUUID() + ".dump");
  const source = new URL(url);
  const env = { ...process.env, PGUSER:decodeURIComponent(source.username),
    PGPASSWORD:decodeURIComponent(source.password), PGHOST:source.hostname,
    PGPORT:source.port || "5432", PGDATABASE:decodeURIComponent(source.pathname.slice(1)),
    PGSSLMODE:source.searchParams.get("sslmode") || process.env.PGSSLMODE || "prefer" };
  const temp = target + ".partial";
  try {
    await run("pg_dump", ["-Fc","-f",temp], {env,timeout:1800000,windowsHide:true});
    await run("pg_restore", ["--list",temp], {timeout:60000,windowsHide:true,maxBuffer:16*1024*1024});
    await rename(temp,target);
    return target;
  } catch {
    await rm(temp,{force:true});
    throw Error("No se pudo crear o leer el índice de la copia.");
  }
}
