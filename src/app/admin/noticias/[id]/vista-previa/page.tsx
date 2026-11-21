import Link from "next/link";
import { eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { getDb } from "@/db";
import { news } from "@/db/schema";
import { Placeholder } from "@/components/ui";

export default async function Preview({ params }: { params: Promise<{ id: string }> }) {
  const id = Number((await params).id);
  const [n] = await getDb().select().from(news).where(eq(news.id, id));
  if (!n) notFound();
  return (
    <article className="flex max-w-[860px] flex-col gap-5">
      <p className="m-0 rounded-lg border border-dashed border-muted px-4 py-2 text-sm text-muted">Vista previa. Así se verá al publicarla. <Link href={`/admin/noticias/${id}`} className="link">Volver a editar</Link></p>
      <h1 className="m-0 text-[clamp(34px,5vw,56px)] font-extrabold leading-[1.05]">{n.title}</h1>
      <p className="m-0 text-xl text-muted">{n.excerpt}</p>
      <Placeholder label="IMAGEN DE LA NOTICIA" className="h-[280px] rounded-2xl" />
      {n.body.split("\n\n").map((p, i) => <p key={i} className="m-0 text-lg leading-relaxed">{p}</p>)}
    </article>
  );
}
