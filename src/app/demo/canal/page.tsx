import { eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { Shell } from "@/components/shell";
import { Container } from "@/components/ui";
import { getDb } from "@/db";
import { users, creatorProfiles } from "@/db/schema";
import { isCreatorDemo, previewRoles } from "@/lib/creator-demo";
import { channelProof } from "@/lib/creator-verification";
export const dynamic = "force-dynamic";
export default async function DemoChannel({
  searchParams,
}: {
  searchParams: Promise<{ perfil?: string }>;
}) {
  if (!isCreatorDemo()) notFound();
  const { perfil } = await searchParams;
  if (perfil && perfil !== "bruma") notFound();
  const bruma = perfil === "bruma";
  const game = bruma ? "VALORANT" : "Counter-Strike 2";
  const [p] = await getDb()
    .select({ profile: creatorProfiles })
    .from(creatorProfiles)
    .innerJoin(users, eq(users.id, creatorProfiles.userId))
    .where(
      eq(
        users.email,
        bruma ? previewRoles.capitanValorant.email : previewRoles.canal.email,
      ),
    );
  if (!p) notFound();
  return (
    <Shell>
      <Container className="landing-wrap">
        <header className="feature-panel">
          <p className="overline">Canal simulado · Biografía pública</p>
          <h1>{bruma ? "OXY_Bruma" : "Pulso Live"}</h1>
          <p>
            {p.profile.followers.toLocaleString("es-ES")} seguidores ·{game}
          </p>
        </header>
        <section className="op-card">
          <h2>Sobre el canal</h2>
          <p>
            Directos de {game} y torneos de comunidad. Código de verificación de
            FASE1 publicado por el titular:
          </p>
          <code>{channelProof(p.profile.userId, p.profile.channel)}</code>
        </section>
      </Container>
    </Shell>
  );
}
