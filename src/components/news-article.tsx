import Link from "next/link";
import { ArrowLeft, ArrowUpRight, CalendarDays, Layers3, UsersRound } from "lucide-react";
import type { games, news } from "@/db/schema";
import { fmtDate } from "@/lib/format";
import { newsSections } from "@/lib/opportunities";
import { newsTournament } from "@/lib/queries";
import { formatNames } from "@/lib/weekly";
import { ArticleBody } from "./article-body";
import { EditionTrophy } from "./edition-trophy";
import { NewsCover } from "./news-cover";

export async function NewsArticle({item, game}: {item: typeof news.$inferSelect; game: typeof games.$inferSelect | null}) {
  const edition = await newsTournament(item.tournamentId);
  const cup = edition?.tournament;
  const href = cup && edition ? `/${edition.gameSlug}/torneos/${cup.slug}` : null;
  const section = newsSections[item.section as keyof typeof newsSections] ?? "Noticias";
  return <article className="story">
    <Link className="story-back" href="/noticias"><ArrowLeft size={16}/> Todas las noticias</Link>
    <header className="story-mast">
      <div className="story-intro">
        <div className="story-meta"><span>{section}</span>{game && <Link href={`/${game.slug}`}>{game.name}</Link>}</div>
        <h1>{item.title}</h1>
        <p>{item.excerpt}</p>
        <div className="story-byline">
          {item.publishAt && <time dateTime={item.publishAt.toISOString()}>{fmtDate(item.publishAt, {day:"numeric", month:"long", year:"numeric"})}</time>}
          {cup && <a href="#agenda">Consultar horarios ↓</a>}
        </div>
      </div>
      <NewsCover slug={item.slug} game={game?.slug} alt={item.coverAlt}/>
    </header>
    {cup && <dl className="story-facts">
      <div><CalendarDays/><dt>Primer partido</dt><dd>{fmtDate(cup.startsAt,{day:"numeric",month:"long",timeZone:cup.timezone})}</dd></div>
      <div><UsersRound/><dt>Capacidad</dt><dd>{cup.slots} equipos</dd></div>
      <div><Layers3/><dt>Formato</dt><dd>{formatNames[cup.format] ?? cup.format} · BO{cup.bestOf}</dd></div>
    </dl>}
    <div className={cup ? "story-content with-edition" : "story-content"}>
      <div>
        <ArticleBody body={item.body}/>
        {cup && <section className="story-prizes">
          <EditionTrophy edition={cup.id} name={cup.name}/>
          <div><h2>Premios de la edición</h2>
            <p>El campeón suma el trofeo de {cup.name} a su palmarés.</p>
            {cup.prizes.some(Boolean) && <ol>{cup.prizes.map((prize,i)=>prize && <li key={i}><b>{i+1}.º</b><span>{prize}</span></li>)}</ol>}
          </div>
        </section>}
      </div>
      {cup && href && <aside id="agenda" className="story-agenda" aria-label="Agenda del torneo">
        <h2>Agenda del torneo</h2>
        <p>Hora local · {cup.timezone}</p>
        <ol>{([
          ["Cierre de inscripciones",cup.registrationClosesAt],
          ["Cierre del check-in",cup.checkinClosesAt],
          ["Primer partido",cup.startsAt],
        ] as const).map(([label,date])=><li key={label}><span>{label}</span><time dateTime={date.toISOString()}>{fmtDate(date,{day:"numeric",month:"short",year:"numeric",hour:"2-digit",minute:"2-digit", timeZone:cup.timezone})}</time></li>)}</ol>
        <Link href={href} className="story-action">Ver ficha del torneo <ArrowUpRight size={17}/></Link>
      </aside>}
    </div>
  </article>;
}
