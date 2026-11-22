"use server";
import { cookies } from "next/headers";
import { createHash, randomUUID } from "node:crypto";
import { and, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { helpRatings, supportFaq } from "@/db/schema";
import { isCreatorDemo } from "@/lib/creator-demo";

export async function rateHelp(id: number, resolved: boolean) {
  if (!Number.isSafeInteger(id) || id <= 0 || typeof resolved !== "boolean")
    return false;
  const db = getDb(),
    [faq] = await db
      .select({ id: supportFaq.id })
      .from(supportFaq)
      .where(and(eq(supportFaq.id, id), eq(supportFaq.published, true)));
  if (!faq) return false;
  const jar = await cookies(),
    name = isCreatorDemo() ? "keko_demo" : "keko_rating";
  let visitor = jar.get(name)?.value;
  if (!visitor || !/^[-a-f0-9]{36}$/.test(visitor)) {
    visitor = randomUUID();
    jar.set(name, visitor, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 90,
    });
  }
  const key = createHash("sha256")
    .update(visitor + "|" + id)
    .digest("hex");
  await db
    .insert(helpRatings)
    .values({ key, faqId: id, resolved })
    .onConflictDoUpdate({
      target: helpRatings.key,
      set: { resolved, updatedAt: new Date() },
    });
  return true;
}
