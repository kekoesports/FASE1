import Link from "next/link";
import { Shell } from "@/components/shell";
import { Container, SectionTitle, ClubBadge } from "@/components/ui";
import { allClubs } from "@/lib/queries";

export const dynamic = "force-dynamic";
export const metadata = { title: "Clubes" };

export default async function Clubes() {
  const cs = await allClubs();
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
            </Link>
          </div>
        </header>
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
      </Container>
    </Shell>
  );
}
