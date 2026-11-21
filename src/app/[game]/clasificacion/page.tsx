import { notFound } from "next/navigation";
import { SectionTitle, StatusPill, Card } from "@/components/ui";
import { StandingsTable } from "@/components/competition";
import { currentSeason, gameBySlug, publishedStandings } from "@/lib/queries";
import { fmtDate } from "@/lib/format";

export default async function Clasificacion({ params }: { params: Promise<{ game: string }> }) {
  const g = await gameBySlug((await params).game);
  if (!g) notFound();
  const season = await currentSeason(g.id);
  const v = season ? await publishedStandings(season.id) : null;
  return (
    <div className="flex flex-col gap-6">
      <SectionTitle as="h1">Clasificación de temporada</SectionTitle>
      {v ? <>
        <Card className="flex flex-wrap items-center gap-x-5 gap-y-3 px-5 py-4">
          <StatusPill status="official" label={`Versión oficial n.º ${v.version}`} />
          <span className="flex-[1_1_320px] text-muted">Publicada el {fmtDate(v.publishedAt, { day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit" })}. Los resultados posteriores se suman al publicar la siguiente versión.</span>
        </Card>
        <StandingsTable rows={v.data} />
        <p className="m-0 max-w-[760px] text-sm text-muted">Abre una fila para ver qué torneo aportó cada punto y con qué plantilla. «=» indica puesto compartido: el reglamento todavía no separa a esos clubes. Los cuatro primeros juegan las finales de temporada.</p>
      </> : <p className="text-muted">Aún no hay clasificación publicada.</p>}
    </div>
  );
}
