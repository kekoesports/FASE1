import { after } from "next/server";
import { isCreatorDemo } from "@/lib/creator-demo";
import { syncPatches } from "@/lib/patches";
let nextRefresh = 0;
import { pageMeta } from "@/lib/seo";
import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { patchNotes } from "@/db/schema";
import { gameBySlug } from "@/lib/queries";
import { LocalTime } from "@/components/local-time";
export async function generateMetadata({
  params,
}: {
  params: Promise<{ game: string }>;
}) {
  const g = await gameBySlug((await params).game);
  return g
    ? pageMeta(
        "Parches y novedades de " + g.name,
        "Consulta parches y novedades del circuito amateur y semiprofesional de " +
          g.name +
          " en España.",
        "/" + g.slug + "/actualizaciones",
      )
    : {};
}
export default async function Page({
  params,
}: {
  params: Promise<{ game: string }>;
}) {
  const { game } = await params,
    g = await gameBySlug(game);
  if (!g) notFound();
  const [p] = await getDb()
    .select()
    .from(patchNotes)
    .where(eq(patchNotes.game, game));
  if (
    isCreatorDemo() &&
    Date.now() >= nextRefresh &&
    (!p || Date.now() - p.checkedAt.getTime() > 6 * 3600000)
  ) {
    nextRefresh = Date.now() + 300000;
    after(async () => {
      await syncPatches(getDb());
    });
  }
  return (
    <article className="feature-copy">
      <small>OBSERVATORIO COMPETITIVO · {g.short}</small>
      <h1>Actualizaciones de {g.name}</h1>
      {p ? (
        <>
          <h2>Versión {p.version}</h2>
          <p>
            Última lectura correcta ·{" "}
            <LocalTime iso={p.checkedAt.toISOString()} mode="datetime" />
          </p>
          <h3>Qué revisar antes de competir</h3>
          <p>{p.impact}</p>
          <p>
            Estas recomendaciones se generan a partir de las notas. Los cambios
            de reglamento y del pool de una edición requieren revisión de
            organización.
          </p>
          <a href={p.url} className="link">
            Notas oficiales ↗
          </a>
        </>
      ) : (
        <p>Pendiente de la primera lectura de la fuente oficial.</p>
      )}
    </article>
  );
}
