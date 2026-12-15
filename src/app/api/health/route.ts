import { operations } from "@/lib/operations";
import { currentUser } from "@/lib/auth";
import { sql } from "drizzle-orm";
import { getDb } from "@/db";
export const dynamic = "force-dynamic";
export async function GET(req: Request) {
  const ready = new URL(req.url).searchParams.has("ready");
  const worker = new URL(req.url).searchParams.has("worker");
  if (!ready && !worker) return Response.json({ status: "ok" });
  try {
    await getDb().execute(sql`select o.available_at, o.lease_token, t.succeeded_at from outbox o, system_tasks t limit 0`);
    if (worker) {
      const {worker: alive} = await operations(getDb());
      return Response.json({status: alive ? "ok" : "degraded"}, {status:alive ? 200 : 503});
    }
    if (
      !new URL(req.url).searchParams.has("details") ||
      (await currentUser())?.role !== "admin"
    ) {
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
