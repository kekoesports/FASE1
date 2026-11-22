import { PartnerIdentity } from "@/components/partner-identity";
import { pageMeta } from "@/lib/seo";
import Link from "next/link";
import { and, eq, gt, isNull, or } from "drizzle-orm";
import { getDb } from "@/db";
import { sponsors, games, tournaments } from "@/db/schema";
import { Shell } from "@/components/shell";
import { Container } from "@/components/ui";
import { partnerClasses } from "@/lib/opportunities";
import { isCreatorDemo } from "@/lib/creator-demo";
export const dynamic = "force-dynamic";
export const metadata = pageMeta(
  "Partners y patrocinadores de FASE1",
  "Marcas, instituciones y proveedores tecnológicos que apoyan la competición amateur.",
  "/partners",
);
export default async function Page() {
  const db = getDb(),
    [rows, gs, ts] = await Promise.all([
      db
        .select()
        .from(sponsors)
        .where(
          and(
            eq(sponsors.active, true),
            eq(sponsors.category, "general"),
            or(
              isNull(sponsors.validUntil),
              gt(sponsors.validUntil, new Date()),
            ),
          ),
        )
        .orderBy(sponsors.sort, sponsors.id),
      db.select().from(games).where(eq(games.visible, true)),
      db.select().from(tournaments),
    ]);
  const seen = new Set<string>();
  const partners = rows
    .filter((s) => {
      const [game, event] = s.placement.split("/");
      if (game === "home" || game === "directorio") return true;
      const g = gs.find((x) => x.slug === game);
      return (
        !!g &&
        (!event ||
          ts.some(
            (t) =>
              t.slug === event && t.gameId === g.id && t.status !== "draft",
          ))
      );
    })
    .sort(
      (a, b) => Number(b.placement === "home") - Number(a.placement === "home") ||
        Number(b.tier === "principal") - Number(a.tier === "principal"),
    )
    .filter((s) => {
      const key = s.name.trim().toLowerCase();
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  return (
    <Shell>
      <Container className="landing-wrap alliances">
        <header className="partner-mast">
          <p className="overline">Alianzas del circuito</p>
          <h1>Partners de FASE1</h1>
          <p>
            Las marcas sostienen las copas, los partners tecnológicos aportan
            herramientas y las instituciones acercan el circuito a sus
            comunidades.
          </p>
          <Link className="cta" href="/contacto?tipo=patrocinio#marcas">
            Quiero patrocinar FASE1 ↗
          </Link>
        </header>
        {isCreatorDemo() && (
          <small>
            Escaparate de demostración. Las activaciones y las identidades
            gráficas de muestra ilustran cómo se presenta una colaboración.
          </small>
        )}
        {Object.entries(partnerClasses).map(([kind, label]) => {
          const brands = partners.filter(
            (s) =>
              (s.partnerClass === "tecnologia" ||
              s.partnerClass === "institucional"
                ? s.partnerClass
                : s.tier === "principal"
                  ? "principal"
                  : "general") === kind,
          );
          return (
            <section className="partner-family" key={kind} id={kind}>
              <h2>{label}</h2>
              {brands.length ? (
                <div className="partner-wall">
                  {brands.map((s) => (
                    <article className="brand-tile" key={s.id}>
                      <PartnerIdentity
                        name={s.name}
                        description={s.description}
                        demo={isCreatorDemo()}
                        creative={s.creative}
                      />
                      {/^https?:\/\//i.test(s.url) ? (
                        <a
                          className="link"
                          href={s.url}
                          rel="sponsored noopener noreferrer"
                        >
                          Web de {s.name} ↗
                        </a>
                      ) : (
                        <Link
                          className="link"
                          href={
                            "/contacto?interes=" +
                            encodeURIComponent(
                              "una activación como la de " + s.name,
                            ) +
                            "#marcas"
                          }
                        >
                          Consultar activación ↗
                        </Link>
                      )}
                    </article>
                  ))}
                </div>
              ) : (
                <Link className="link" href="/contacto?tipo=patrocinio#marcas">
                  Solicitar información de esta categoría ↗
                </Link>
              )}
            </section>
          );
        })}
      </Container>
    </Shell>
  );
}
