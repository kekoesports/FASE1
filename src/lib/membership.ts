import { sql } from "drizzle-orm";
import type { DB } from "@/db";

export type MemberDB = DB | Parameters<Parameters<DB["transaction"]>[0]>[0];
export async function admitted(db: MemberDB, userId: number) {
  const [row] = await db
    .select({ id: sql<number>`id` })
    .from(sql`fase1_members`)
    .where(sql`id=${userId}`);
  return !!row;
}
