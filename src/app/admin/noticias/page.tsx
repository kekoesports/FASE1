import Link from "next/link";
import { desc, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { games, news } from "@/db/schema";
import { StatusPill } from "@/components/ui";
import { Flash } from "@/components/flash";
import { fmtDateTime } from "@/lib/format";

export default async function AdminNoticias({ searchParams }: { searchParams: Promise<{ ok?: string; error?: string }> }) {
  const sp = await searchParams;
  const rows = await getDb().select({ n: news, g: games }).from(news).leftJoin(games, eq(games.id, news.gameId)).orderBy(desc(news.updatedAt));
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="m-0 text-4xl font-extrabold uppercase">Noticias</h1>
        <Link href="/admin/noticias/nueva" className="inline-flex min-h-11 items-center rounded-lg bg-brand px-4 font-semibold !text-on-brand no-underline">Nueva noticia</Link>
      </div>
      <Flash ok={sp.ok} error={sp.error} />
      <div className="overflow-x-auto rounded-xl border border-line bg-surface">
        <table className="w-full min-w-[760px] border-collapse text-left">
          <thead><tr className="border-b border-line text-[13px] text-muted"><th className="px-5 py-3 font-normal">Título</th><th className="font-normal">Juego</th><th className="font-normal">Estado</th><th className="font-normal">Fecha</th><th /></tr></thead>
          <tbody>
            {rows.map(({ n, g }) => (
              <tr key={n.id} className="border-b border-line last:border-0">
                <td className="px-5 py-3 font-semibold">{n.title}{n.featured && <span className="ml-2 rounded bg-surface-2 px-2 py-0.5 text-xs font-normal">Destacada</span>}</td>
                <td className="text-sm text-muted">{g?.name ?? "Liga"}</td>
                <td><StatusPill status={n.status === "scheduled" ? "scheduled_news" : n.status} /></td>
                <td className="text-sm text-muted">{n.publishAt ? fmtDateTime(n.publishAt) : "Sin fecha"}</td>
                <td className="pr-5 text-right"><Link href={`/admin/noticias/${n.id}`} className="link">Editar</Link></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

export const metadata={title:"Noticias · Panel"};
