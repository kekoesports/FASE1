import { currentUser } from "@/lib/auth";
import { sql } from "drizzle-orm";
import { getDb } from "@/db";
export const dynamic = "force-dynamic";
export async function GET(req: Request) {
  const ready = new URL(req.url).searchParams.has("ready");
  if (!ready) return Response.json({ status: "ok" });
  try {
    if (
      !new URL(req.url).searchParams.has("details") ||
      (await currentUser())?.role !== "admin"
    ) {
      await getDb().execute(sql`select 1`);
      return Response.json({ status: "ready" });
    }
    const rows = (x: unknown) =>
      (Array.isArray(x) ? x : (x as { rows: unknown[] }).rows) as Record<
        string,
        unknown
      >[];
    const [r] = rows(
      await getDb().execute(
        sql`select count(*)::int as pending, extract(epoch from now() - min(created_at))::int as oldest from outbox where sent_at is null`,
      ),
    );
    const [d] = rows(
      await getDb().execute(
        sql`select count(*)::int as open, extract(epoch from now() - min(opened_at))::int as oldest from disputes where status = 'open'`,
      ),
    );
    return Response.json({ status: "ready", outbox: r, disputes: d });
  } catch {
    return Response.json(
      { status: "not_ready", error: "Base de datos no disponible" },
      { status: 503 },
    );
  }
}
