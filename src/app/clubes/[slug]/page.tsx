import {canRepresentClub} from "@/lib/club-agreement";
import {displayFoundation} from "@/lib/foundation-date";
import {ClubAgreement} from "@/components/club-agreement";
import {CreatorDirectory} from "@/components/creator-directory";
import {balance} from "@/lib/kekos";import {getDb as dbKekos} from "@/db";
import {EditionTrophy} from "@/components/edition-trophy";
import {Openings} from "@/components/openings";
import {pageMeta} from "@/lib/seo";
import {ApplyClub} from "@/components/club-showcase";
import {Broadcasts} from "@/components/broadcasts";
import { ClubStats } from "@/components/club-stats";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Shell } from "@/components/shell";
import { Container, SectionTitle, Card, ClubBadge, Trophy } from "@/components/ui";
import { clubBySlug } from "@/lib/queries";
import { fmtDate } from "@/lib/format";
import { currentUser } from "@/lib/auth";
import { profileFixtures } from "@/lib/queries";
import { ProfileFixtures } from "@/components/profile-fixtures";
import { PlayerPortrait } from "@/components/player-portrait";

export const dynamic = "force-dynamic";

export async function generateMetadata({params}:{params:Promise<{slug:string;}>}){const {slug}=await params,r=await clubBySlug(slug);return r?pageMeta(r.club.name,"Plantillas, trayectoria y palmarés de "+r.club.name+" en FASE1.","/clubes/"+slug):{};}
export default async function Club({ params,searchParams }: { params: Promise<{ slug: string }>;searchParams:Promise<{ok?:string;error?:string;firmaError?:string;inscripcion?:string}> }) {
  const data = await clubBySlug((await params).slug);
  if (!data) notFound();
  const { club, roster, titles, rivals } = data;
  const viewer=await currentUser();
  const query = await searchParams;
  const tournament = Number(query.inscripcion);
  const canSign = !!viewer?.player && !viewer.player.isMinor && await canRepresentClub(dbKekos(),viewer.id,club.slug);
  const fixtures=await profileFixtures({club:club.id});
  const honors=await balance(dbKekos(),{kind:"club",id:club.id});
  const byGame = new Map<string, typeof roster>();
  for (const r of roster) byGame.set(r.g.name, [...(byGame.get(r.g.name) ?? []), r]);
  return (
    <Shell active="clubes">
      <div className="club-mast">
        <Container className="flex flex-wrap items-center gap-8 py-12">
          <ClubBadge slug={club.slug} tag={club.tag} size={100} />
          <div className="flex flex-col gap-3">
            {club.partner && club.admission==="approved" && <p className="overline">Club partner de FASE1</p>}
            <SectionTitle as="h1">{club.name}</SectionTitle>
            {club.foundedOn && <p>Fundado el {displayFoundation(club.foundedOn)}</p>}
            <p className="club-wallet">{honors.available} kekos del club · {honors.played} series oficiales</p>
            {roster.some(r=>r.p.id===viewer?.player?.id && r.m.role==="captain")&&<Link className="link" href="/equipo">Gestionar mi club ↗</Link>}
            <a className="link" href="#normativa-del-club">Normativa y firma ↓</a>
            <div className="flex flex-wrap gap-2">{[...byGame.keys()].map((g) => <span key={g} className="rounded-full border border-line px-3 py-1 text-[13px]">{g}</span>)}</div>
          </div>
        </Container>
      </div>
      <Container className="flex flex-wrap gap-8 pb-22 pt-12">
        <div className="flex min-w-0 flex-[999_1_560px] flex-col gap-10">
          <ProfileFixtures rows={fixtures}/>
          <section className="feature-copy"><small>EL CLUB</small><h2>Trayectoria</h2><p>{club.showcase?.history||club.name+" compite en el circuito FASE1. Consulta sus plantillas, cruces oficiales y palmarés."}</p>{club.showcase?.sponsors.length? <p><b>Patrocinadores</b> · {club.showcase.sponsors.join(" / ")}</p>:null}{club.showcase?.social&&<a className="link" href={club.showcase.social}>Redes del club ↗</a>} {club.showcase?.video==="/emision-demo"&&<video className="club-video" preload="none" controls poster="/media-kit/espera.png" src="/media-kit/cabecera.mp4"/>} {club.showcase?.video&&club.showcase.video!=="/emision-demo"&&<a className="cta secondary" href={club.showcase.video}>Ver vídeo del club ↗</a>}</section><Broadcasts club={club.id}/><section aria-labelledby="palmares" className="flex flex-col gap-4">
            <SectionTitle id="palmares" size="md">Palmarés</SectionTitle>
            {titles.length ? (
              <ul className="m-0 flex list-none flex-wrap gap-6 p-0">
                {titles.map((t) => (
                  <li key={t.t.id} className="flex w-[180px] flex-col items-center gap-2 text-center">
                    <EditionTrophy name={t.t.name} edition={t.t.id}/>
                    <Link className="link" href={"/"+t.g.slug+"/torneos/"+t.t.slug}>{t.t.name} ↗</Link>
                    <span className="text-[13px] text-muted">{t.g.name} · {fmtDate(t.t.startsAt)}</span>
                  </li>
                ))}
              </ul>
            ) : <p className="m-0 text-muted">Sin títulos todavía.</p>}
          </section>
          <CreatorDirectory club={club.slug}/><ClubStats data={data}/>
          <section aria-labelledby="plantilla" className="flex flex-col gap-4">
            <SectionTitle id="plantilla" size="md">Plantilla</SectionTitle>
            {[...byGame.entries()].map(([g, list]) => (
              <Card key={g} className="overflow-hidden">
                <h3 className="m-0 border-b border-line px-5 py-3 font-mono text-[13px] font-medium uppercase tracking-[0.08em] text-muted">{g}</h3>
                <ul className="m-0 grid list-none p-0 [grid-template-columns:repeat(auto-fit,minmax(min(220px,100%),1fr))]">
                  {list.map((r) => (
                    <li key={r.m.id} className="flex items-center justify-between gap-3 border-b border-line px-5 py-3">
                      <Link href={`/jugadores/${encodeURIComponent(r.p.nick)}`} className="inline-flex items-center gap-2 font-semibold hover:underline"><PlayerPortrait nick={r.p.nick} src={r.p.avatarConsent?r.p.portrait:null} size={34}/>{r.p.nick}</Link>
                      <span className="text-[13px] text-muted">{r.m.role === "captain" ? "Capitán" : "Jugador"}</span>
                    </li>
                  ))}
                </ul>
              </Card>
            ))}
          </section>
        </div>
        <div className="flex min-w-0 flex-[1_1_340px] flex-col gap-8">
          <ClubAgreement clubId={club.id} slug={club.slug} canSign={canSign} canDownload={canSign || viewer?.role === "admin"} tournamentId={Number.isSafeInteger(tournament) && tournament > 0 ? tournament : null} error={query.firmaError}/>
          <section className="feature-copy"><h2>Trayectoria en FASE1</h2><p>{honors.events} torneos disputados · {honors.played} series oficiales</p>{honors.badges.map(b=><strong className="rank-movement" key={b}>{b} </strong>)}</section><Openings club={club.id}/><ApplyClub club={club.id} slug={club.slug} notice={await searchParams}/><Card className="flex flex-col gap-3 p-6">
            <h2 className="m-0 text-[22px] font-extrabold">Rivalidades</h2>
            <span className="text-sm text-muted">Cruces oficiales, en todos los juegos</span>
            <ul className="m-0 list-none p-0">
              {rivals.slice(0, 6).map((r) => (
                <li key={r.club.id} className="flex items-center gap-3 border-t border-line py-3">
                  <ClubBadge slug={r.club.slug} tag={r.club.tag} size={36} />
                  <div className="flex flex-1 flex-col"><Link href={`/clubes/${r.club.slug}`} className="font-semibold no-underline hover:underline">{r.club.name}</Link><span className="text-[13px] text-muted">{r.w + r.l} cruces</span></div>
                  <span className="tnum font-mono text-xl font-semibold" aria-label={`${r.w} victorias y ${r.l} derrotas`}>{r.w} – {r.l}</span>
                </li>
              ))}
            </ul>
          </Card>

        </div>
      </Container>
    </Shell>
  );
}
