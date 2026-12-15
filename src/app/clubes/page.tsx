import { Openings } from "@/components/openings";
import {displayFoundation} from "@/lib/foundation-date";
import {pageMeta} from "@/lib/seo";
import {eq,and,sql} from "drizzle-orm";import {getDb} from "@/db";import {matches,registrations} from "@/db/schema";
import Link from "next/link";
import { Shell } from "@/components/shell";
import { Container, SectionTitle, ClubBadge } from "@/components/ui";
import { allClubs } from "@/lib/queries";

export const dynamic = "force-dynamic";
export const metadata=pageMeta("Clubes de FASE1","Consulta las plantillas, los creadores y el palmarés de los clubes del circuito.","/clubes");

export default async function Clubes() {
  const cs = await allClubs();
  const admitted=cs.filter(c=>c.admission==="approved"),oldest=admitted.flatMap(c=>c.foundedOn?[c.foundedOn]:[]).sort()[0];
  const counts=await getDb().select({id:registrations.clubId,n:sql<number>`count(distinct ${matches.tournamentId})::int`}).from(matches).innerJoin(registrations,sql`${registrations.id} in (${matches.regAId},${matches.regBId})`).where(and(eq(matches.status,"official"),sql`${matches.regAId} is not null and ${matches.regBId} is not null`)).groupBy(registrations.clubId);const most=Math.max(0,...counts.filter(row=>admitted.some(c=>c.id===row.id)).map(r=>r.n));
  return (
    <Shell active="clubes">
      <Container className="landing-wrap">
        <header className="feature-panel club-intake">
          <div>
            <p className="overline">Clubes FASE1</p>
            <h1>
              Entra con <em>tu equipo.</em>
            </h1>
            <p>
              El capitán presenta al club. Una vez admitido, podrá elegir torneo
              e inscribir a sus cinco titulares.
            </p>
            <Link className="cta" href="/alta">
              Solicitar acceso como equipo ↗
            </Link> <Link className="link" href="#convocatorias">Ver puestos abiertos ↓</Link>
          </div>
        </header>
        <div className="channel-grid"><section className="feature-copy"><small>Fecha de fundación</small><h2>Club más longevo</h2>{oldest && <p>{displayFoundation(oldest)}</p>}{!oldest && <p>Pendiente de confirmar las fechas de fundación.</p>}{oldest&&admitted.filter(c=>c.foundedOn===oldest).map(c=><Link className="club-byline" key={c.id} href={"/clubes/"+c.slug}><ClubBadge slug={c.slug} tag={c.tag}/>{c.name}</Link>)}</section><section className="feature-copy"><small>{most} torneos disputados</small><h2>Mayor participación</h2>{counts.filter(c=>c.n===most).map(r=>{const c=admitted.find(c=>c.id===r.id);return c&&<Link className="club-byline" key={c.id} href={"/clubes/"+c.slug}><ClubBadge slug={c.slug} tag={c.tag}/>{c.name}</Link>})}</section></div>
        <section>
          <h2 className="sub-title">Clubes partners</h2>
          <div className="partner-list">
            {cs
              .filter((c) => c.partner && c.admission === "approved")
              .map((c) => (
                <Link
                  className="partner-mark"
                  href={"/clubes/" + c.slug}
                  key={c.id}
                >
                  <ClubBadge slug={c.slug} tag={c.tag} size={48} />
                  {c.name}
                </Link>
              ))}
            {!cs.some((c) => c.partner && c.admission === "approved") && (
              <div className="partner-mark">
                <ClubBadge tag="NV" size={48} />
                <div>
                  Nébula Five<small>Ejemplo de club partner</small>
                </div>
              </div>
            )}
          </div>
        </section>
        <div className="club-directory-layout"><section>
        <SectionTitle size="md">Directorio de clubes</SectionTitle>
        <p className="m-0 text-muted">
          {cs.length} clubes, en orden alfabético.
        </p>
        <ul className="m-0 grid list-none gap-4 p-0 [grid-template-columns:repeat(auto-fit,minmax(min(260px,100%),1fr))]">
          {cs.map((c) => (
            <li key={c.id}>
              <Link
                href={`/clubes/${c.slug}`}
                className="flex min-h-11 items-center gap-3.5 rounded-xl border border-line bg-surface p-4 no-underline hover:border-brand"
              >
                <ClubBadge slug={c.slug} tag={c.tag} size={44} />
                <span className="font-semibold">{c.name}</span>
              </Link>
            </li>
          ))}
        </ul>
        </section><aside><Openings /></aside></div>
      </Container>
    </Shell>
  );
}
