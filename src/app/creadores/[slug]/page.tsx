import Link from "next/link";
import { notFound } from "next/navigation";
import { and, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { clubs } from "@/db/schema";
import { Shell } from "@/components/shell";
import { Container, ClubBadge } from "@/components/ui";
import { creatorDirectory, memberChannels } from "@/lib/creator-directory";
import { pageMeta, publicOrigin } from "@/lib/seo";
type Props = { params: Promise<{ slug: string }> };
async function profile({ params }: Props) {
  const { slug } = await params;
  const editorial = creatorDirectory.find((c) => c.slug === slug);
  if (editorial) return { kind: "editorial" as const, ...editorial };
  if (!/^miembro-[1-9][0-9]{0,8}$/.test(slug)) notFound();
  const affiliations = await memberChannels(undefined, Number(slug.slice(8)));
  if (!affiliations.length) notFound();
  return { kind: "member" as const, ...affiliations[0], slug, affiliations };
}
export async function generateMetadata(props: Props) {
  const c = await profile(props);
  return pageMeta(
    c.name + " · " + c.clubName,
    "Canal público de " +
      c.name +
      ", creador de la comunidad de " +
      c.clubName +
      ".",
    "/creadores/" + c.slug,
  );
}
export default async function Page(props: Props) {
  const c = await profile(props),
    origin = publicOrigin();
  if (c.kind === "member")
    return (
      <Shell>
        <Container className="landing-wrap legal-copy">
          <Link href="/creadores" className="link">
            ← Creadores
          </Link>
          <header className="profile-mast">
            <div>
              <p className="overline">Canal verificado por FASE1</p>
              <h1>{c.name}</h1>
            </div>
            <a className="cta" href={c.channel}>
              Abrir canal ↗
            </a>
          </header>
          <section>
            <h2>Clubes en el circuito</h2>
            {c.affiliations.map((a) => (
              <p key={a.club}>
                <Link href={"/clubes/" + a.club}>{a.clubName} ↗</Link>
              </p>
            ))}
          </section>
        </Container>
      </Shell>
    );
  const [club] = await getDb()
    .select({ id: clubs.id })
    .from(clubs)
    .where(and(eq(clubs.slug, c.club), eq(clubs.admission, "approved")));
  return (
    <Shell>
      <Container className="landing-wrap legal-copy">
        <Link href="/creadores" className="link">
          ← Creadores
        </Link>
        <header className="profile-mast">
          <ClubBadge slug={c.club} tag="MT" size={70} />
          <div>
            <p className="overline">{c.clubName} / Twitch</p>
            <h1>{c.name}</h1>
          </div>
          <a className="cta" href={c.channel}>
            Abrir canal ↗
          </a>
        </header>
        <section>
          <h2>Comunidad y emisiones</h2>
          <p>
            {c.clubName} incluye a {c.name} en su directorio de creadores y
            documenta su participación en MT Spooky Season, la programación de
            octubre del club.
          </p>
          <p>
            <a href={c.event}>Ver la crónica del club ↗</a>
          </p>
          {club && (
            <Link href={"/clubes/" + c.club}>
              Ver la ficha de {c.clubName} ↗
            </Link>
          )}
        </section>
        <section>
          <h2>Fuente de la ficha</h2>
          <p>
            Referencia editorial revisada el {c.reviewed}. El canal recoge los
            horarios de emisión que publique su titular.
          </p>
          <a href={c.source}>Directorio oficial de {c.clubName} ↗</a>
        </section>
        {origin && (
          <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{
              __html: JSON.stringify({
                "@context": "https://schema.org",
                "@type": "ProfilePage",
                url: origin + "/creadores/" + c.slug,
                mainEntity: {
                  "@type": "Person",
                  name: c.name,
                  sameAs: [c.channel],
                  affiliation: {
                    "@type": "Organization",
                    name: c.clubName,
                    url: c.source,
                  },
                },
              }).replace(/</g, "\\u003c"),
            }}
          />
        )}
      </Container>
    </Shell>
  );
}
