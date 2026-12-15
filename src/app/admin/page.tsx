import { operations } from "@/lib/operations";
import {operatorFields} from "@/lib/operator";
import { currentUser } from "@/lib/auth";
import { can } from "@/lib/permissions";
import Link from "next/link";
import { and, eq, inArray, lte, sql } from "drizzle-orm";
import { getDb } from "@/db";
import { matches, news, tournaments, tickets, clubs, creatorProfiles, communityBriefs } from "@/db/schema";
import { Card } from "@/components/ui";
import { matchesWithClubs, openDisputes } from "@/lib/queries";
import { fmtDateTime } from "@/lib/format";

export default async function Panel() {
  const db = getDb();
  const [[drafts], [openT], [noResult], disputes, official, user] = await Promise.all([
    db.select({ n: sql<number>`count(*)::int` }).from(news).where(inArray(news.status, ["draft", "scheduled"])),
    db.select({ n: sql<number>`count(*)::int` }).from(tournaments).where(eq(tournaments.status, "registration")),
    db.select({ n: sql<number>`count(*)::int` }).from(matches).where(and(eq(matches.status, "live"), lte(matches.scheduledAt, new Date()))),
    openDisputes(), matchesWithClubs(and(eq(matches.status,"official"),sql`${matches.regAId} is not null and ${matches.regBId} is not null`),3), currentUser(),
  ]);
  const health = user?.role === "admin" && db.$kind !== "pglite" ? await operations(db) : null;
  const count={n:sql<number>`count(*)::int`};
  const [[unassigned], pending]=await Promise.all([db.select(count).from(tickets).where(and(inArray(tickets.status,["open","assigned"]),sql`${tickets.assigned} is null`)),can(user?.role,"users.manage")?Promise.all([db.select(count).from(clubs).where(eq(clubs.admission,"pending")),db.select(count).from(creatorProfiles).where(eq(creatorProfiles.status,"pending")),db.select(count).from(communityBriefs).where(inArray(communityBriefs.state,["pending","review"]))]):null]);
  const tiles: [number, string, string, boolean][] = [
    [disputes.length, "reclamaciones esperan decisión", "/admin/partidos", disputes.length > 0],
    [noResult.n, "partidos en juego sin resultado", "/admin/partidos", noResult.n > 0],
    [drafts.n, "noticias sin publicar", "/admin/noticias", false],
    [openT.n, "torneos con inscripción abierta", "/admin/torneos", false],
  ];
  return (
    <>
      <h1 className="m-0 text-4xl font-extrabold uppercase">Pendiente<span className="text-brand">.</span></h1>
      {health?.degraded && <aside role="status" className="rounded-xl border border-line bg-bg-raised p-4">
        <strong>{!health.worker ? "Automatizaciones sin señal" : health.queue.exhausted ? "Hay avisos bloqueados" : !health.backup ? "Falta una copia reciente" : "Revisa las tareas y los avisos pendientes"}</strong>{" · "}
        <Link className="link" href="/admin/sistema">Estado del sistema ↗</Link>
      </aside>}
      {user?.role==="admin" && operatorFields().some(x=>!x.value) && <p role="status">Antes de la apertura pública, completa los datos del responsable: {operatorFields().filter(x=>!x.value).map(x=>x.label).join(", ")}. <Link className="link" href="/privacidad">Revisar privacidad</Link></p>}
      <div className="grid gap-4 [grid-template-columns:repeat(auto-fit,minmax(min(220px,100%),1fr))]">
        {tiles.map(([n, l, href, warn]) => (
          <Link key={l} href={href} className={`flex items-center gap-4 rounded-xl border bg-surface p-5 no-underline hover:bg-surface-2 ${warn ? "border-2 border-warn" : "border-line"}`}>
            <span className={`tnum font-mono text-4xl font-semibold ${warn ? "text-warn" : ""}`}>{n}</span><span className="font-semibold">{l}</span>
          </Link>
        ))}
      </div>
      <Link className="cta" href="/admin/partidos">Abrir control de partidos ↗</Link>
      <section className="crm-sheet"><h2>Atención a participantes</h2><div className="crm-recent"><Link href="/admin/soporte"><strong>{unassigned.n} tickets sin asignar</strong><span>Tomar el expediente, consultar el partido y responder ↗</span></Link>{pending&&<><Link href="/admin/solicitudes"><strong>{pending[0][0].n} clubes · {pending[1][0].n} canales pendientes</strong><span>Revisar admisión o comprobar el canal ↗</span></Link><Link href="/admin/comunidades"><strong>{pending[2][0].n} propuestas de comunidad</strong><span>Revisar el formato y preparar acceso de creador ↗</span></Link></>}</div></section>
      <section className="crm-sheet"><h2>Últimas actas oficiales</h2>
        {official.length ? <div className="crm-recent">{official.map(r=><Link key={r.m.id} href={"/admin/partidos/"+r.m.id+"/acta"}><small>{r.t.name} · Ronda {r.m.round}</small><strong>{r.a?.name} {r.m.scoreA} – {r.m.scoreB} {r.b?.name}</strong><span>Revisar acta ↗</span></Link>)}</div> : <p>Las actas aparecerán cuando se confirme el primer resultado.</p>}
      </section>
      <section className="crm-sheet"><h2>Editar y previsualizar</h2><div className="crm-recent">
        <Link href="/admin/banners"><strong>Portada</strong><span>Imagen, titular y llamada a la acción ↗</span></Link>
        {can(user?.role,"sponsors.edit") && <Link href="/admin/patrocinadores"><strong>Patrocinios</strong><span>Diseño y ubicación de cada marca ↗</span></Link>}
        <Link href="/admin/noticias/nueva"><strong>Noticias</strong><span>Crear una pieza y revisar su lectura ↗</span></Link>
      </div></section>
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
