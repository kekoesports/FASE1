import { and, desc, eq, gte, isNull, ne, sql } from "drizzle-orm";
import { Activity, Bell, Database, HardDrive, RefreshCw } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getDb } from "@/db";
import { auditLog, matches, outbox, serverRooms } from "@/db/schema";
import { currentUser } from "@/lib/auth";
import { operations, retryNotice } from "@/lib/operations";
import { hostEnabled } from "@/lib/cs2-config";
import { AutoRefresh } from "./refresh";

async function admin() {
  const user = await currentUser();
  if (!user) redirect("/entrar?next=/admin/sistema");
  if (user.role !== "admin") redirect("/cuenta");
  return user;
}

async function retry(data: FormData) {
  "use server";
  const user = await admin();
  const id = Number(data.get("id"));
  if (!Number.isSafeInteger(id) || id < 1 || id > 2147483647) redirect("/admin/sistema");
  const ok = await retryNotice(getDb(), user.id, id);
  redirect("/admin/sistema?aviso=" + (ok ? "cola" : "actualizado"));
}

const date = (d?: Date | null) => d ? d.toLocaleString("es-ES", {
  timeZone:"Europe/Madrid",day:"2-digit",month:"short",hour:"2-digit",minute:"2-digit",second:"2-digit"
}) : "Sin registro";
const box = "rounded-2xl border border-line bg-bg-raised p-5";
const types:Record<string,string> = {
  checkin_closed_early:"Cierre de check-in", trophy_awarded:"Entrega de trofeo",
  trophy_revoked:"Corrección de trofeo", password_reset:"Recuperación de acceso"
};

export default async function System({searchParams}:{searchParams:Promise<{aviso?:string}>}) {
  await admin();
  const db = getDb();
  const demo = db.$kind === "pglite";
  const [state, failed, history, [rooms]] = await Promise.all([
    operations(db),
    db.select({id:outbox.id, kind:outbox.kind, at:outbox.createdAt, attempts:outbox.attempts})
      .from(outbox).where(and(isNull(outbox.sentAt),gte(outbox.attempts,10))).orderBy(outbox.id).limit(20),
    db.select({id:auditLog.id, event:auditLog.entityId, actor:auditLog.actorId, at:auditLog.createdAt, sent:outbox.sentAt})
      .from(auditLog).leftJoin(outbox,eq(auditLog.entityId,outbox.id))
      .where(and(eq(auditLog.action,"outbox.retry"),eq(auditLog.entity,"outbox"))).orderBy(desc(auditLog.id)).limit(5),
    db.select({count:sql<number>`count(*)::int`}).from(serverRooms).innerJoin(matches,eq(serverRooms.matchId,matches.id))
      .where(and(eq(serverRooms.demo,false),ne(matches.status,"official"))),
  ]);
  const {queue,worker,task,backup} = state;
  const {aviso} = await searchParams;
  const cards = [
    {icon:Database,label:"Base de datos",value:demo?"PGlite":"PostgreSQL",hint:"Consultas operativas",ok:true},
    {icon:Activity,label:"Automatizaciones",value:demo?"Demo":worker?"En línea":"Sin señal",hint:"Último pulso · "+date(task("worker")?.succeededAt),ok:worker},
    {icon:Bell,label:"Avisos pendientes",value:String(queue.pending + queue.exhausted),hint:queue.exhausted?queue.exhausted+(queue.exhausted===1?" bloqueado":" bloqueados"):queue.pending?"Más antiguo · "+queue.oldest+" s":"Cola al día",ok:!queue.exhausted && queue.oldest<=120},
    {icon:HardDrive,label:"Última copia",value:task("backup")?.failed?"Fallida":backup?"Al día":"Sin copia reciente",hint:date(task("backup")?.succeededAt),ok:backup},
  ];
  return <>
    <AutoRefresh/>
    <header className="flex flex-wrap items-end justify-between gap-3">
      <div><p className="mb-2 font-mono text-xs uppercase tracking-widest text-brand">Operaciones · ADMIN</p>
        <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">Estado del sistema<span className="text-brand">.</span></h1></div>
      <Link href="/admin/sistema" className="inline-flex items-center gap-2 text-sm text-muted"><RefreshCw size={15}/> Cada 15 s · {date(new Date())}</Link>
    </header>
    {demo && <p>Demo local sin procesos de producción. Las copias y el servicio de avisos requieren PostgreSQL.</p>}
    {!worker && !demo && <p role="alert" className={box}>No hay pulso reciente. Revisa el proceso de automatizaciones y su conexión. La web sigue disponible para arbitrar.</p>}
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      {cards.map(({icon:Icon,label,value,hint,ok})=><div key={label} className={box}>
        <div className="flex items-center justify-between gap-1 text-sm text-muted">{label}<Icon size={19} className={ok?"text-brand":"text-amber-300"}/></div>
        <p className="my-3 text-2xl font-bold">{value}</p><p className="text-xs text-muted">{hint}</p>
      </div>)}
    </div>
    <div className="grid items-start gap-5 lg:grid-cols-[1.25fr_1fr]">
      <section className={box}><h2 className="text-xl font-bold">Tareas programadas</h2>
        <p className="my-2 text-xs text-muted">Último ciclo correcto · Hora de Madrid</p>
        {state.jobs.map(({key,label,row,ok})=><div key={key} className="flex flex-wrap items-center justify-between gap-2 border-t border-line py-4">
          <div><strong>{label}</strong><p className="mt-1 text-xs text-muted">{date(row?.succeededAt)}</p></div>
          <span className={"text-sm font-bold "+(ok?"text-brand":"text-amber-300")}>{ok?"Al día":row?.failed?"Fallida":row?"Con retraso":"Sin registro"}</span>
        </div>)}
        <p className="text-xs text-muted">Cada ciclo comprueba si hay trabajo. Un ciclo correcto no acredita el envío de correos ni la conexión con Twitch.</p>
      </section>
      <div className="grid gap-4">
        <section className={box}>
          <h2 className="flex justify-between gap-2 text-xl font-bold">Avisos bloqueados <span className={queue.exhausted?"text-amber-300":"text-brand"}>{queue.exhausted}</span></h2>
          {aviso && <p role="status" className="my-3 text-brand">{aviso==="cola"?"Aviso devuelto a la cola.":"El aviso ya cambió de estado."}</p>}
          <p className="my-3 text-sm text-muted">{failed.length?"Tras 10 intentos se detiene el envío. Corrige la causa antes de reintentar.":"Ningún aviso ha agotado sus intentos."}</p>
          {failed.map(f=><form action={retry} key={f.id} className="flex flex-wrap items-center justify-between gap-3 border-t border-line py-3">
            <input type="hidden" name="id" value={f.id}/><div><b>#{f.id} · {types[f.kind] ?? "Aviso"}</b><p className="text-xs text-muted">{f.attempts} intentos · {date(f.at)}</p></div>
            <button disabled={demo} className="min-h-11 rounded-lg bg-brand px-4 font-bold text-on-brand disabled:opacity-50">Reintentar</button>
          </form>)}
          {queue.exhausted>20 && <p>Se muestran los 20 más antiguos.</p>}
          {history.length>0 && <h3 className="mt-4 font-semibold">Últimos reintentos</h3>}
          {history.map(h=><p className="mt-2 text-sm" key={h.id}>#{h.event} · {h.sent?"Procesado":"Sin completar"}<span className="block text-xs text-muted">ADMIN #{h.actor} · {date(h.at)}</span></p>)}
        </section>
        <section className={box}><h2 className="text-xl font-bold">Servidores CS2</h2>
          <p className="my-3 text-sm">{rooms.count} reservas reales activas · {hostEnabled()?"Agente configurado":"Sin agente configurado"}</p>
          <Link className="link" href="/admin/servidores">Revisar salas ↗</Link></section>
        <section className={box}><h2 className="font-bold">Recuperación</h2><p className="mt-2 text-sm text-muted">El indicador de copia exige un archivo con índice legible en las últimas 26 h. La restauración se verifica por separado.</p></section>
      </div>
    </div>
  </>;
}
