import Link from "next/link";
import { eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { getDb } from "@/db";
import { games, news } from "@/db/schema";
import { NewsArticle } from "@/components/news-article";

export default async function Preview({ params }: { params: Promise<{ id: string }> }) {
  const id = Number((await params).id);
  const [row] = await getDb().select({n: news, game: games}).from(news).leftJoin(games,eq(games.id,news.gameId)).where(eq(news.id, id));
  if (!row) notFound();
  return (
    <>
      <p className="m-0 rounded-lg border border-dashed border-muted px-4 py-2 text-sm text-muted">Vista previa. Así se verá al publicarla. <Link href={`/admin/noticias/${id}`} className="link">Volver a editar</Link></p>
      <NewsArticle item={row.n} game={row.game}/>
    </>
  );
}
