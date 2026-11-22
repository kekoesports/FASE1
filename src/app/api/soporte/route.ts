import { currentUser } from "@/lib/auth";
import { supportFeed, guestHelp } from "@/lib/support";
export async function GET(request: Request) {
  const user = await currentUser();
  const headers = { "Cache-Control": "private, no-store" };
  if (!user) return Response.json(await guestHelp(), { headers });
  const q = new URL(request.url).searchParams;
  const ids = ["ticket", "partido", "after"].map((k) => Number(q.get(k) || 0));
  if (ids.some((n) => !Number.isSafeInteger(n) || n < 0 || n > 2147483647))
    return new Response(null, { status: 400 });
  return Response.json(
    await supportFeed(user, ids[0], ids[1], q.has("after") ? ids[2] : null),
    { headers: { "Cache-Control": "private, no-store" } },
  );
}
