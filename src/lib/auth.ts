import { cache } from "react";
import {isCreatorDemo} from "./creator-demo";
import { cookies } from "next/headers";
import { randomBytes } from "node:crypto";
import { eq, and, gt } from "drizzle-orm";
import { getDb } from "@/db";
import { sessions, users, players } from "@/db/schema";

const COOKIE = isCreatorDemo() ? "fase1_copa_demo" : "sid";

export async function createSession(userId: number) {
  const id = randomBytes(32).toString("hex");
  const expiresAt = new Date(Date.now() + 14 * 24 * 3600_000);
  await getDb().insert(sessions).values({ id, userId, expiresAt });
  (await cookies()).set(COOKIE, id, { httpOnly: true, sameSite: "lax", path: "/", expires: expiresAt, secure: process.env.NODE_ENV === "production" });
}

export async function destroySession() {
  const c = await cookies();
  const id = c.get(COOKIE)?.value;
  if (id) await getDb().delete(sessions).where(eq(sessions.id, id));
  c.delete(COOKIE);
}

export const currentUser = cache(async function currentUser() {
  const id = (await cookies()).get(COOKIE)?.value;
  if (!id) return null;
  const [row] = await getDb().select({ id: users.id, email: users.email, role: users.role, player: players })
    .from(sessions).innerJoin(users, eq(users.id, sessions.userId))
    .leftJoin(players, eq(players.userId, users.id))
    .where(and(eq(sessions.id, id), gt(sessions.expiresAt, new Date())));
  return row ?? null;
});
export type CurrentUser = NonNullable<Awaited<ReturnType<typeof currentUser>>>;
