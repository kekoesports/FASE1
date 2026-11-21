import {SponsorStrip} from "@/components/sponsor-strip";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Card, ClubBadge, SectionTitle, StatusPill } from "@/components/ui";
import { Bracket } from "@/components/competition";
import { LocalTime } from "@/components/local-time";
import { gameBySlug, tournamentBySlug } from "@/lib/queries";
import { placementLabel } from "@/lib/format";

export default async function Torneo({ params }: { params: Promise<{ game: string; slug: string }> }) {
  const p = await params;
  const g = await gameBySlug(p.game);
  if (!g) notFound();
  const data = await tournamentBySlug(g.id, p.slug);
  if (!data) notFound();
  const { t, ms, regs, placements, rule } = data;
  return (
    <div className="flex flex-col gap-10">
      <header className="tournament-cover"><div className="tournament-copy">
        <nav aria-label="Ruta" className="text-sm text-muted"><Link href={`/${g.slug}/torneos`} className="hover:text-ink">Torneos Open</Link> / {t.name}</nav>
        <p className="overline">FASE1 / {g.name} · BO{t.bestOf}</p><div className="flex flex-wrap items-end justify-between gap-4">
          <SectionTitle as="h1">{t.name}</SectionTitle>
          <StatusPill status={t.status} />
        </div>
        <span className="text-muted"><LocalTime iso={t.startsAt.toISOString()} mode="datetime" /> · Eliminación simple al mejor de {t.bestOf} · {regs.length} / {t.slots} clubes{t.broadcastFinal ? " · Final en directo" : ""}</span>
        {t.status==="registration" && t.registrationClosesAt>new Date() && regs.length<t.slots && <div className="arena-actions"><Link className="cta" href={"/cuenta/inscribir/"+t.id}>Inscribir mi equipo ↗</Link><Link href="/clubes" className="ghost">Solicitar acceso al circuito</Link></div>}
      </div></header>
      {["registration","checkin"].includes(t.status) && <dl className="event-timeline">{[["Cierre de inscripción",t.registrationClosesAt],["Cierre de check-in",t.checkinClosesAt],["Inicio del torneo",t.startsAt]].map(([label,date])=><div key={String(label)}><dt>{String(label)}</dt><dd><LocalTime iso={(date as Date).toISOString()} mode="datetime"/></dd></div>)}</dl>}
      <SponsorStrip scope={g.slug+"/"+t.slug}/>
      {rule && <details className="op-card"><summary>Reglamento de esta edición · {rule.version}</summary>{rule.sections.map(s=><p key={s.title}>{s.body}</p>)}</details>}
      <section aria-labelledby="cuadro" className="flex flex-col gap-4">
        <h2 id="cuadro" className="m-0 text-2xl font-extrabold uppercase">Cuadro</h2>
        <Bracket rows={ms} />
      </section>
      <section aria-labelledby="inscritos" className="flex flex-col gap-4">
        <h2 id="inscritos" className="m-0 text-2xl font-extrabold uppercase">Clubes inscritos</h2>
        <Card className="overflow-hidden">
          <ul className="m-0 list-none p-0">
            {!regs.length && <li className="p-5 text-muted">Aquí aparecerán los equipos cuando confirmen su inscripción.</li>}
            {regs.map(({ r, c }, i) => (
              <li key={r.id} className={`flex flex-wrap items-center gap-3 px-5 py-3 ${i ? "border-t border-line" : ""}`}>
                <span className="tnum w-8 font-mono text-muted">{r.seed}</span>
                <ClubBadge tag={c.tag} size={32} />
                <Link href={`/clubes/${c.slug}`} className="flex-1 font-semibold no-underline hover:underline">{c.name}</Link>
                {placements.get(r.id) ? <span className="text-sm text-muted">{placementLabel(placements.get(r.id)!)}</span> : <span className="text-sm text-muted">{r.status === "checked_in" ? "Check-in hecho" : r.status === "no_show" ? "No presentado" : "Inscrito"}</span>}
              </li>
            ))}
          </ul>
        </Card>
      </section>
    </div>
  );
}
