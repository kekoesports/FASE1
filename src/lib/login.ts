import { eq, and, sql } from "drizzle-orm";
import { users } from "@/db/schema";
import type { DB } from "@/db";
import { verifyPassword } from "./password";
export async function authenticate(db: DB, email: string, password: string) {
  if (!email || email.length > 200 || !password || password.length > 128)
    return null;
  const fresh = sql`(${users.loginWindow} is null or ${users.loginWindow}<=now()-interval '10 minutes')`;
  const [attempt] = await db
    .update(users)
    .set({
      loginWindow: sql`case when ${fresh} then now() else ${users.loginWindow} end`,
      loginAttempts: sql`case when ${fresh} then 1 else ${users.loginAttempts}+1 end`,
    })
    .where(
      and(eq(users.email, email), sql`(${fresh} or ${users.loginAttempts}<12)`),
    )
    .returning({
      id: users.id,
      hash: users.passwordHash,
      count: users.loginAttempts,
    });
  if (!attempt || !(await verifyPassword(password, attempt.hash))) return null;
  await db
    .update(users)
    .set({ loginAttempts: 0, loginWindow: null })
    .where(
      and(eq(users.id, attempt.id), eq(users.loginAttempts, attempt.count)),
    );
  return attempt.id;
}
