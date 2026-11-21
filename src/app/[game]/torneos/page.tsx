import Link from "next/link";
import { notFound } from "next/navigation";
import { Card, SectionTitle, StatusPill } from "@/components/ui";
import { LocalTime } from "@/components/local-time";
import { gameBySlug, tournamentsForGame } from "@/lib/queries";

const GROUPS = [["registration", "Inscripción abierta"], ["live", "En juego"], ["checkin", "Check-in"], ["finished", "Finalizados"]] as const;

export default async function Torneos({ params }: { params: Promise<{ game: string }> }) {
  const g = await gameBySlug((await params).game);
  if (!g) notFound();
  const ts = await tournamentsForGame(g.id);
  return (
    <div className="flex flex-col gap-10">
      <SectionTitle as="h1">Torneos Open</SectionTitle>
      {GROUPS.map(([st, label]) => {
        const list = ts.filter((t) => t.status === st);
        if (!list.length) return null;
        return (
          <section key={st} aria-label={label} className="flex flex-col gap-4">
            <h2 className="m-0 font-mono text-[13px] font-medium uppercase tracking-[0.1em] text-muted">{label}</h2>
            <ul className="m-0 grid list-none gap-5 p-0 [grid-template-columns:repeat(auto-fit,minmax(min(300px,100%),1fr))]">
              {list.map((t) => (
                <li key={t.id}><Card className="open-poster">
                  <Link className="poster-photo" href={`/${g.slug}/torneos/${t.slug}`} aria-label={`Ver ${t.name}`}><img src={t.status === "finished" ? "/arena.webp" : "/equipo-arena.webp"} alt="" loading="lazy"/><img className="poster-mark" src={`/games/${g.slug}.webp`} alt={g.name}/></Link>
                  <div className="poster-info"><StatusPill status={t.status} />
                  <h3 className="m-0 text-2xl font-extrabold uppercase leading-[1.05]"><Link href={`/${g.slug}/torneos/${t.slug}`} className="no-underline hover:underline">{t.name}</Link></h3>
                  <span className="text-muted"><LocalTime iso={t.startsAt.toISOString()} mode="datetime" /> · Bo{t.bestOf}</span>
                  <span className="tnum font-mono">{t.registered} / {t.slots} clubes</span>
                </div></Card></li>
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}
