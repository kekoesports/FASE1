import { ClubStats } from "@/components/club-stats";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Shell } from "@/components/shell";
import { Container, SectionTitle, Card, ClubBadge, Trophy } from "@/components/ui";
import { clubBySlug } from "@/lib/queries";
import { fmtDate } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function Club({ params }: { params: Promise<{ slug: string }> }) {
  const data = await clubBySlug((await params).slug);
  if (!data) notFound();
  const { club, roster, titles, rivals } = data;
  const byGame = new Map<string, typeof roster>();
  for (const r of roster) byGame.set(r.g.name, [...(byGame.get(r.g.name) ?? []), r]);
  return (
    <Shell active="clubes">
      <div className="border-b border-line bg-bg-raised">
        <Container className="flex flex-wrap items-center gap-8 py-12">
          <ClubBadge slug={club.slug} tag={club.tag} size={100} />
          <div className="flex flex-col gap-3">
            {club.partner && club.admission==="approved" && <p className="overline">Club partner de FASE1</p>}
            <SectionTitle as="h1">{club.name}</SectionTitle>
            <div className="flex flex-wrap gap-2">{[...byGame.keys()].map((g) => <span key={g} className="rounded-full border border-line px-3 py-1 text-[13px]">{g}</span>)}</div>
          </div>
        </Container>
      </div>
      <Container className="flex flex-wrap gap-8 pb-22 pt-12">
        <div className="flex min-w-0 flex-[999_1_560px] flex-col gap-10">
          <section aria-labelledby="palmares" className="flex flex-col gap-4">
            <SectionTitle id="palmares" size="md">Palmarés</SectionTitle>
            {titles.length ? (
              <ul className="m-0 flex list-none flex-wrap gap-6 p-0">
                {titles.map((t) => (
                  <li key={t.t.id} className="flex w-[180px] flex-col items-center gap-2 text-center">
                    <Trophy tier="gold" size={84} label={`Campeón de ${t.t.name}`} />
                    <Link className="link" href={"/"+t.g.slug+"/torneos/"+t.t.slug}>{t.t.name} ↗</Link>
                    <span className="text-[13px] text-muted">{t.g.name} · {fmtDate(t.t.startsAt)}</span>
                  </li>
                ))}
              </ul>
            ) : <p className="m-0 text-muted">Sin títulos todavía.</p>}
          </section>
          <ClubStats data={data}/>
          <section aria-labelledby="plantilla" className="flex flex-col gap-4">
            <SectionTitle id="plantilla" size="md">Plantilla</SectionTitle>
            {[...byGame.entries()].map(([g, list]) => (
              <Card key={g} className="overflow-hidden">
                <h3 className="m-0 border-b border-line px-5 py-3 font-mono text-[13px] font-medium uppercase tracking-[0.08em] text-muted">{g}</h3>
                <ul className="m-0 grid list-none p-0 [grid-template-columns:repeat(auto-fit,minmax(min(220px,100%),1fr))]">
                  {list.map((r) => (
                    <li key={r.m.id} className="flex items-center justify-between gap-3 border-b border-line px-5 py-3">
                      <Link href={`/jugadores/${encodeURIComponent(r.p.nick)}`} className="font-mono font-semibold no-underline hover:underline">{r.p.nick}</Link>
                      <span className="text-[13px] text-muted">{r.m.role === "captain" ? "Capitán" : "Jugador"}</span>
                    </li>
                  ))}
                </ul>
              </Card>
            ))}
          </section>
        </div>
        <div className="flex min-w-0 flex-[1_1_340px] flex-col gap-8">
          <Card className="flex flex-col gap-3 p-6">
            <h2 className="m-0 text-[22px] font-extrabold">Rivalidades</h2>
            <span className="text-sm text-muted">Cruces oficiales, en todos los juegos</span>
            <ul className="m-0 list-none p-0">
              {rivals.slice(0, 6).map((r) => (
                <li key={r.club.id} className="flex items-center gap-3 border-t border-line py-3">
                  <ClubBadge slug={r.club.slug} tag={r.club.tag} size={36} />
                  <div className="flex flex-1 flex-col"><Link href={`/clubes/${r.club.slug}`} className="font-semibold no-underline hover:underline">{r.club.name}</Link><span className="text-[13px] text-muted">{r.w + r.l} cruces</span></div>
                  <span className="tnum font-mono text-xl font-semibold" aria-label={`${r.w} victorias y ${r.l} derrotas`}>{r.w} – {r.l}</span>
                </li>
              ))}
            </ul>
          </Card>

        </div>
      </Container>
    </Shell>
  );
}
