import {pageMeta} from "@/lib/seo";
import { notFound } from "next/navigation";
import { SectionTitle, StatusPill, Card } from "@/components/ui";
import { StandingsTable } from "@/components/competition";
import { seasonsForGame, gameBySlug, publishedStandings } from "@/lib/queries";
import { fmtDate } from "@/lib/format";

export async function generateMetadata({params}:{params:Promise<{game:string}>}){const g=await gameBySlug((await params).game);return g?pageMeta("Clasificación de "+g.name,"Consulta clasificación del circuito amateur y semiprofesional de "+g.name+" en España.","/"+g.slug+"/clasificacion"):{};}
export default async function Clasificacion({ params,searchParams }: { params: Promise<{ game: string }>;searchParams:Promise<{temporada?:string}> }) {
  const g = await gameBySlug((await params).game);
  if (!g) notFound();
  const seasons=await seasonsForGame(g.id), id=(await searchParams).temporada;
  const season=id?seasons.find(s=>s.id===Number(id)):seasons[0];
  if(id&&!season)notFound();
  const v = season ? await publishedStandings(season.id) : null;
  return (
    <div className="flex flex-col gap-6">
      <SectionTitle as="h1">Clasificación de temporada</SectionTitle>
      {seasons.length>1&&<form className="flex flex-wrap items-center gap-3"><label>Temporada <select className="rounded border border-line bg-surface p-2" name="temporada" defaultValue={season?.id}>{seasons.map(s=><option key={s.id} value={s.id}>{s.name} · {s.year}</option>)}</select></label><button className="cta secondary">Ver clasificación</button></form>}
      {v ? <>
        <Card className="flex flex-wrap items-center gap-x-5 gap-y-3 px-5 py-4">
          <StatusPill status="official" label={`Versión oficial n.º ${v.version}`} />
          <span className="flex-[1_1_320px] text-muted">Publicada el {fmtDate(v.publishedAt, { day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit" })}. {season?.closedAt ? "Clasificación final de temporada." : "Clasificación provisional de temporada."}</span>
        </Card>
        <StandingsTable rows={v.data} />
        <p className="m-0 max-w-[760px] text-sm text-muted">Abre una fila para ver qué torneo aportó cada punto y con qué plantilla. «=» indica puesto compartido: el reglamento todavía no separa a esos clubes.</p>
      </> : <p className="text-muted">Aún no hay clasificación publicada.</p>}
    </div>
  );
}
