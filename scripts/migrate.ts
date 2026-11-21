import "dotenv/config";
import { createDb, DEFAULT_URL } from "../src/db";

export async function runMigrations(db: ReturnType<typeof createDb>) {
  if (db.$kind === "pglite") {
    const { migrate } = await import("drizzle-orm/pglite/migrator");
    await migrate(db as never, { migrationsFolder: "./drizzle" });
  } else {
    const { migrate } = await import("drizzle-orm/postgres-js/migrator");
    await migrate(db, { migrationsFolder: "./drizzle" });
  }
}

if (process.argv[1]?.replace(/\\/g, "/").endsWith("scripts/migrate.ts")) {
  const url = process.argv[2] ?? (process.env.DATABASE_URL || DEFAULT_URL);
  const db = createDb(url);
  await runMigrations(db);
  console.log("Migraciones aplicadas");
  await db.$client.end();
}
