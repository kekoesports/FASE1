import {pageMeta} from "@/lib/seo";
import {Openings} from "@/components/openings";import {newsSections} from "@/lib/opportunities";import {visibleGames} from "@/components/site";
import {NewsCover} from "@/components/news-cover";
import Link from "next/link";
import { Shell } from "@/components/shell";
import { Container, SectionTitle } from "@/components/ui";
import { latestNews } from "@/lib/queries";
import { fmtDate } from "@/lib/format";

export const dynamic = "force-dynamic";
export const metadata=pageMeta("Noticias del circuito","Resultados, convocatorias y novedades de los clubes de VALORANT, LoL y CS2.","/noticias");

export default async function Noticias({searchParams}:{searchParams:Promise<{seccion?:string;juego?:string}>}) {
 const q=await searchParams,gs=await visibleGames(),game=gs.find(g=>g.slug===q.juego),section=Object.hasOwn(newsSections,q.seccion??"")?q.seccion:undefined;
 const items=await latestNews(50,game?.id,section);
  return (
    <Shell active="noticias">
      <Container className="flex flex-col gap-8 py-14">
        <SectionTitle as="h1" size="xl">Noticias</SectionTitle>
        <form className="filter-bar"><label>Sección<select name="seccion" defaultValue={section??""}><option value="">Todas las noticias</option>{Object.entries(newsSections).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></label><label>Circuito<select name="juego" defaultValue={game?.slug??""}><option value="">Todos los juegos</option>{gs.map(g=><option key={g.id} value={g.slug}>{g.name}</option>)}</select></label><button className="cta">Filtrar noticias</button></form>{(!section||section==="convocatorias")&&<Openings game={game?.slug}/>}<div className="editorial-board">
          {items.map((r,i) => (
            <article key={r.n.id} data-game={r.game?.slug} className="flex flex-col gap-3.5">
              <Link aria-label={r.n.title} href={"/noticias/"+r.n.slug}><NewsCover slug={r.n.slug} game={r.game?.slug}/></Link>
              <span className="text-[13px] text-muted">{newsSections[r.n.section as keyof typeof newsSections]} · {r.game?.name ?? "Liga"} · {fmtDate(r.n.publishAt)}</span>
              <h2 className="m-0 text-[22px] font-semibold leading-[1.2]"><Link href={`/noticias/${r.n.slug}`} className="no-underline hover:underline">{r.n.title}</Link></h2>
              <p className="m-0 text-muted">{r.n.excerpt}</p>
            </article>
          ))}
        </div>{!items.length&&<p>Sin noticias publicadas para esta selección.</p>}
      </Container>
    </Shell>
  );
}
