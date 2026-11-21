import Link from "next/link";
import { notFound } from "next/navigation";
import { Shell } from "@/components/shell";
import { Container, Placeholder } from "@/components/ui";
import { newsBySlug } from "@/lib/queries";
import { fmtDate } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function Noticia({ params }: { params: Promise<{ slug: string }> }) {
  const r = await newsBySlug((await params).slug);
  if (!r) notFound();
  return (
    <Shell active="noticias" game={r.game?.slug}>
      <Container className="flex max-w-[860px] flex-col gap-6 py-14">
        <span className="text-sm text-muted">{r.game ? <Link href={`/${r.game.slug}`} className="hover:text-ink">{r.game.name}</Link> : "Liga"} · {fmtDate(r.n.publishAt)}</span>
        <h1 className="m-0 text-[clamp(34px,5vw,56px)] font-extrabold leading-[1.05]">{r.n.title}</h1>
        <p className="m-0 text-xl text-muted">{r.n.excerpt}</p>
        <div className={"news-image news-banner news-image-"+(r.n.slug==="convocatoria-creadores"?1:r.n.slug==="admision-clubes"?2:0)} aria-hidden="true"/>
        {r.n.body.split("\n\n").map((p, i) => <p key={i} className="m-0 max-w-[68ch] text-lg leading-relaxed">{p}</p>)}
        <Link href="/noticias" className="link">Volver a noticias</Link>
      </Container>
    </Shell>
  );
}
