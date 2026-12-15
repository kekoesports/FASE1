import { and, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { redemptionFiles, redemptions } from "@/db/schema";
import { requireMember } from "@/lib/guard";

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireMember("/cuenta/kekos");
  const id = Number((await params).id);
  const headers = { "Cache-Control": "private, no-store" };
  if (!Number.isSafeInteger(id) || id < 1 || id > 2147483647) return new Response(null, { status: 404, headers });
  const [file] = await getDb().select({ name: redemptionFiles.filename, body: redemptionFiles.body })
    .from(redemptionFiles).innerJoin(redemptions, eq(redemptions.id, redemptionFiles.redemptionId))
    .where(and(eq(redemptions.id, id), eq(redemptions.account, user.id), eq(redemptions.status, "delivered")));
  if (!file) return new Response(null, { status: 404, headers });
  return new Response(new Uint8Array(Buffer.from(file.body, "base64")), { headers: {
    ...headers, "Content-Type": "application/zip", "X-Content-Type-Options": "nosniff",
    "Content-Disposition": `attachment; filename="${file.name}"`,
  } });
}