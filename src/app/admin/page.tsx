import Link from "next/link";
import { and, eq, inArray, lte, sql } from "drizzle-orm";
import { getDb } from "@/db";
import { matches, news, tournaments } from "@/db/schema";
import { Card } from "@/components/ui";
import { openDisputes } from "@/lib/queries";
import { fmtDateTime } from "@/lib/format";

export default async function Panel() {
  const db = getDb();
  const [[drafts], [openT], [noResult], disputes] = await Promise.all([
    db.select({ n: sql<number>`count(*)::int` }).from(news).where(inArray(news.status, ["draft", "scheduled"])),
    db.select({ n: sql<number>`count(*)::int` }).from(tournaments).where(eq(tournaments.status, "registration")),
    db.select({ n: sql<number>`count(*)::int` }).from(matches).where(and(eq(matches.status, "live"), lte(matches.scheduledAt, new Date()))),
    openDisputes(),
  ]);
  const tiles: [number, string, string, boolean][] = [
    [disputes.length, "reclamaciones esperan decisión", "/admin/partidos", disputes.length > 0],
    [noResult.n, "partidos en juego sin resultado", "/admin/partidos", noResult.n > 0],
    [drafts.n, "noticias sin publicar", "/admin/noticias", false],
    [openT.n, "torneos con inscripción abierta", "/admin/torneos", false],
  ];
  return (
    <>
      <h1 className="m-0 text-4xl font-extrabold uppercase">Pendiente<span className="text-brand">.</span></h1>
      <div className="grid gap-4 [grid-template-columns:repeat(auto-fit,minmax(min(220px,100%),1fr))]">
        {tiles.map(([n, l, href, warn]) => (
          <Link key={l} href={href} className={`flex items-center gap-4 rounded-xl border bg-surface p-5 no-underline hover:bg-surface-2 ${warn ? "border-2 border-warn" : "border-line"}`}>
            <span className={`tnum font-mono text-4xl font-semibold ${warn ? "text-warn" : ""}`}>{n}</span><span className="font-semibold">{l}</span>
          </Link>
        ))}
      </div>
      <Link className="cta" href="/admin/partidos">Abrir control de partidos ↗</Link>
      <section aria-labelledby="cola" className="flex flex-col gap-3">
        <h2 id="cola" className="m-0 text-2xl font-extrabold uppercase">Cola de reclamaciones</h2>
        {disputes.map((d) => (
          <Card key={d.d.id} className="flex flex-wrap items-center justify-between gap-3 border-warn p-5">
            <div className="flex flex-col gap-1">
              <span className="text-sm text-muted">{d.g.name} · {d.t.name} · abierta el {fmtDateTime(d.d.openedAt)}</span>
              <span className="text-lg font-semibold">{d.opener.name} reclama: {d.d.reason}</span>
              <span className="text-sm text-muted">{d.d.evidence.length} evidencias adjuntas · bloquea el avance del cuadro</span>
            </div>
            <Link href="/admin/partidos" className="inline-flex min-h-11 items-center rounded-lg bg-brand px-4 font-semibold text-on-brand no-underline">Resolver</Link>
          </Card>
        ))}
        {!disputes.length && <p className="m-0 text-muted">No hay reclamaciones abiertas.</p>}
      </section>
    </>
  );
}
