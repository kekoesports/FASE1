import { runtimeDatabase } from "../lib/runtime-db";
import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import postgres from "postgres";
import { drizzle } from "drizzle-orm/postgres-js";
import { PGlite } from "@electric-sql/pglite";
import { drizzle as drizzlePglite } from "drizzle-orm/pglite";
import * as schema from "./schema";

/**
 * Dos modos:
 * - postgres://…  PostgreSQL real (producción, pruebas).
 * - pglite:./ruta PostgreSQL integrado en el proyecto (demo local, sin instalar nada).
 */
function createPgDb(url: string) {
  const client = postgres(url, { max: 10, onnotice: () => {} });
  return Object.assign(drizzle(client, { schema }), { $client: client, $kind: "postgres" as "postgres" | "pglite" });
}
export type DB = ReturnType<typeof createPgDb>;

export const DEFAULT_URL = "pglite:./.data/rivales";

export function createDb(url: string = runtimeDatabase(process.env)): DB {
  if (url.startsWith("pglite:")) {
    const dir = url.slice("pglite:".length);
    mkdirSync(dirname(dir), { recursive: true });
    const client = new PGlite(dir);
    const db = drizzlePglite(client, { schema });
    // Misma API de consultas; solo cambia cómo se cierra la conexión
    return Object.assign(db, { $client: { end: () => client.close() }, $kind: "pglite" as const }) as unknown as DB;
  }
  return createPgDb(url);
}

const g = globalThis as unknown as { __db?: DB };
export function getDb(): DB {
  if (!g.__db) g.__db = createDb();
  return g.__db;
}
export { schema };
