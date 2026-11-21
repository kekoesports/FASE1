import Link from "next/link";
import { eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { getDb } from "@/db";
import { news } from "@/db/schema";
import { NewsForm } from "@/components/news-form";
import { Flash } from "@/components/flash";
import { StatusPill } from "@/components/ui";
import { currentUser } from "@/lib/auth";
import { can } from "@/lib/permissions";

export default async function Editar({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ ok?: string; error?: string }> }) {
  const [n] = await getDb().select().from(news).where(eq(news.id, Number((await params).id)));
  if (!n) notFound();
  const sp = await searchParams; const u = await currentUser();
  return (
    <>
      <div className="flex flex-wrap items-center gap-4"><h1 className="m-0 text-4xl font-extrabold uppercase">Editar noticia</h1><StatusPill status={n.status === "scheduled" ? "scheduled_news" : n.status} /></div>
      <Flash ok={sp.ok} error={sp.error} />
      <Link href={`/admin/noticias/${n.id}/vista-previa`} className="link self-start">Vista previa</Link>
      <NewsForm item={n} canPublish={can(u?.role, "news.publish")} />
    </>
  );
}
