import "dotenv/config";
import { disposableDatabase } from "../src/lib/demo";
import postgres from "postgres";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import { createDb, type DB } from "@/db";
import { seed } from "../scripts/seed";

export const TEST_URL = process.env.TEST_DATABASE_URL ?? "postgres://postgres@localhost:5432/fase1_test";
// Las consultas de la web usan getDb(): apuntarlas a la base de pruebas
process.env.DATABASE_URL = TEST_URL;

/** Base limpia con migraciones y datos de demostración. */
export async function freshDb(): Promise<DB> {
  const target=new URL(TEST_URL);
  const dedicatedQA=["127.0.0.1","localhost"].includes(target.hostname)&&target.pathname==="/fase1_correcciones_test";
  if (!dedicatedQA && !disposableDatabase(TEST_URL)) throw new Error("Se requiere una base de pruebas desechable.");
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
