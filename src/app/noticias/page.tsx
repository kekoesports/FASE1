import {NewsCover} from "@/components/news-cover";
import Link from "next/link";
import { Shell } from "@/components/shell";
import { Container, SectionTitle } from "@/components/ui";
import { latestNews } from "@/lib/queries";
import { fmtDate } from "@/lib/format";

export const dynamic = "force-dynamic";
export const metadata = { title: "Noticias" };

export default async function Noticias() {
  const items = await latestNews(50);
  return (
    <Shell active="noticias">
      <Container className="flex flex-col gap-8 py-14">
        <SectionTitle as="h1" size="xl">Noticias</SectionTitle>
        <div className="editorial-board">
          {items.map((r,i) => (
            <article key={r.n.id} data-game={r.game?.slug} className="flex flex-col gap-3.5">
              <Link aria-label={r.n.title} href={"/noticias/"+r.n.slug}><NewsCover slug={r.n.slug} game={r.game?.slug}/></Link>
              <span className="text-[13px] text-muted">{r.game?.name ?? "Liga"} · {fmtDate(r.n.publishAt)}</span>
              <h2 className="m-0 text-[22px] font-semibold leading-[1.2]"><Link href={`/noticias/${r.n.slug}`} className="no-underline hover:underline">{r.n.title}</Link></h2>
              <p className="m-0 text-muted">{r.n.excerpt}</p>
            </article>
          ))}
        </div>
      </Container>
    </Shell>
  );
}
