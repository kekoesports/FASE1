import {pageMeta} from "@/lib/seo";
import { notFound } from "next/navigation";
import { and, eq, ne } from "drizzle-orm";
import { SectionTitle } from "@/components/ui";
import {MonthCalendar} from "@/components/month-calendar";
import { gameBySlug, matchesWithClubs, tournamentsForGame } from "@/lib/queries";
import { tournaments } from "@/db/schema";


export async function generateMetadata({params}:{params:Promise<{game:string}>}){const g=await gameBySlug((await params).game);return g?pageMeta("Calendario de "+g.name,"Consulta calendario del circuito amateur y semiprofesional de "+g.name+" en España.","/"+g.slug+"/calendario"):{};}
export default async function Calendario({ params, searchParams }: { params: Promise<{ game: string }>; searchParams: Promise<{ torneo?: string; mes?:string }> }) {
  const g = await gameBySlug((await params).game);
  if (!g) notFound();
  const { torneo,mes } = await searchParams;
  const [ts,rows] = await Promise.all([tournamentsForGame(g.id),matchesWithClubs(and(ne(tournaments.status,"draft"),eq(tournaments.gameId, g.id), torneo ? eq(tournaments.slug, torneo) : undefined))]);
  return <section className="flex flex-col gap-6"><SectionTitle as="h1">Calendario</SectionTitle>
    <MonthCalendar slug={g.slug} month={mes} tournament={torneo} options={ts} rows={rows}/>
  </section>;
}
