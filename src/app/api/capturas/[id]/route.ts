import { and, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { matchShots } from "@/db/schema";
import { roomAccess } from "@/lib/room-access";
import { playerRooms } from "@/lib/match-chat";
export async function GET(
  _: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const id = Number((await params).id),
    u = await roomAccess(),
    missing = () =>
      new Response(null, {
        status: 404,
        headers: { "Cache-Control": "private, no-store" },
      });
  if (!u || !Number.isSafeInteger(id)) return missing();
  const db = getDb();
  return db.transaction(async (tx) => {
    const [s] = await tx
      .select({ m: matchShots.matchId })
      .from(matchShots)
      .where(eq(matchShots.id, id));
    if (!s) return missing();
    const [r] = await playerRooms(tx, u.actor, { match: s.m });
    if (!r) return missing();
    const [img] = await tx
      .select({ image: matchShots.image })
      .from(matchShots)
      .where(
        and(
          eq(matchShots.id, id),
          eq(matchShots.regA, r.regA),
          eq(matchShots.regB, r.regB),
        ),
      );
    if (!img) return missing();
    return new Response(new Uint8Array(Buffer.from(img.image, "base64")), {
      headers: {
        "Content-Type": "image/webp",
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  });
}
