import "dotenv/config";
import postgres from "postgres";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import { createDb, type DB } from "@/db";
import { seed } from "../scripts/seed";

export const TEST_URL = process.env.TEST_DATABASE_URL ?? "postgres://postgres@localhost:5432/rivales_test";
// Las consultas de la web usan getDb(): apuntarlas a la base de pruebas
process.env.DATABASE_URL = TEST_URL;

/** Base limpia con migraciones y datos de demostración. */
export async function freshDb(): Promise<DB> {
  const sql = postgres(TEST_URL, { onnotice: () => {} });
  await sql`drop schema if exists public cascade`;
  await sql`drop schema if exists drizzle cascade`;
  await sql`create schema public`;
  await sql.end();
  const db = createDb(TEST_URL);
  await migrate(db, { migrationsFolder: "./drizzle" });
  await seed(db, { quiet: true });
  return db;
}
