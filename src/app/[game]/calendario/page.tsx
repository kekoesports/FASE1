import {pageMeta} from "@/lib/seo";
import { notFound } from "next/navigation";
import { and, eq } from "drizzle-orm";
import { SectionTitle, Card } from "@/components/ui";
import { MatchList } from "@/components/competition";
import { gameBySlug, matchesWithClubs, tournamentsForGame } from "@/lib/queries";
import { tournaments } from "@/db/schema";
import Link from "next/link";

export async function generateMetadata({params}:{params:Promise<{game:string}>}){const g=await gameBySlug((await params).game);return g?pageMeta("Calendario de "+g.name,"Consulta calendario del circuito amateur y semiprofesional de "+g.name+" en España.","/"+g.slug+"/calendario"):{};}
export default async function Calendario({ params, searchParams }: { params: Promise<{ game: string }>; searchParams: Promise<{ torneo?: string }> }) {
  const g = await gameBySlug((await params).game);
  if (!g) notFound();
  const { torneo } = await searchParams;
  const ts = await tournamentsForGame(g.id);
  const rows = await matchesWithClubs(and(eq(tournaments.gameId, g.id), torneo ? eq(tournaments.slug, torneo) : undefined));
  const rounds = Object.fromEntries(ts.map((t) => [t.id, Math.max(0, ...rows.filter((r) => r.t.id === t.id).map((r) => r.m.round))]));
  const byDay = new Map<string, typeof rows>();
  for (const r of [...rows].reverse()) {
    if (!r.m.scheduledAt) continue;
    const key = new Intl.DateTimeFormat("es-ES", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "Europe/Madrid" }).format(r.m.scheduledAt);
    byDay.set(key, [...(byDay.get(key) ?? []), r]);
  }
  return (
    <div className="flex flex-col gap-6">
      <SectionTitle as="h1">Calendario</SectionTitle>
      <nav aria-label="Filtrar por torneo" className="flex flex-wrap gap-2">
        <Link href={`/${g.slug}/calendario`} aria-current={!torneo ? "page" : undefined} className={`inline-flex min-h-11 items-center rounded-full border px-4 text-sm font-semibold no-underline ${!torneo ? "border-ink bg-ink text-bg" : "border-line text-muted"}`}>Todos</Link>
        {ts.map((t) => <Link key={t.id} href={`/${g.slug}/calendario?torneo=${t.slug}`} aria-current={torneo === t.slug ? "page" : undefined} className={`inline-flex min-h-11 items-center rounded-full border px-4 text-sm font-semibold no-underline ${torneo === t.slug ? "border-ink bg-ink text-bg" : "border-line text-muted"}`}>{t.name}</Link>)}
      </nav>
      {[...byDay.entries()].map(([day, list]) => (
        <section key={day} aria-label={day} className="flex flex-col gap-2">
          <h2 className="m-0 font-mono text-[13px] font-medium uppercase tracking-[0.1em] text-muted">{day}</h2>
          <Card className="px-5"><MatchList rows={list.sort((a, b) => +a.m.scheduledAt! - +b.m.scheduledAt!)} rounds={rounds} /></Card>
        </section>
      ))}
      {!byDay.size && <p className="text-muted">No hay partidos.</p>}
      <p className="m-0 text-sm text-muted">Las horas se muestran en tu zona horaria.</p>
    </div>
  );
}
