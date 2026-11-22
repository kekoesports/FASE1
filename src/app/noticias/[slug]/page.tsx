import { notFound } from "next/navigation";
import { NewsArticle } from "@/components/news-article";
import { Shell } from "@/components/shell";
import { newsBySlug } from "@/lib/queries";
import { pageMeta } from "@/lib/seo";

export const dynamic = "force-dynamic";
type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({params}: Props) {
  const {slug} = await params;
  const row = await newsBySlug(slug);
  return row ? pageMeta(row.n.title, row.n.excerpt, "/noticias/" + slug) : {};
}

export default async function Noticia({params}: Props) {
  const row = await newsBySlug((await params).slug);
  if (!row) notFound();
  return <Shell active="noticias" game={row.game?.slug}><NewsArticle item={row.n} game={row.game}/></Shell>;
}
