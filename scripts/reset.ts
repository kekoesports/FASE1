import "dotenv/config";
import { rmSync } from "node:fs";
import postgres from "postgres";
import { DEFAULT_URL } from "../src/db";
const url = process.argv[2] ?? (process.env.DATABASE_URL || DEFAULT_URL);
if (url.startsWith("pglite:")) {
  rmSync(url.slice("pglite:".length), { recursive: true, force: true });
} else {
  const sql = postgres(url, { onnotice: () => {} });
  await sql`drop schema if exists public cascade`;
  await sql`drop schema if exists drizzle cascade`;
  await sql`drop schema if exists pgboss cascade`;
  await sql`create schema public`;
  await sql.end();
}
console.log("Base vaciada");
