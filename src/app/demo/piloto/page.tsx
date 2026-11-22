import Link from "next/link";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { notFound } from "next/navigation";
import { asc, desc, eq } from "drizzle-orm";
import { getDb } from "@/db";
import {
  clubs,
  matches,
  registrations,
  tickets,
  tournaments,
} from "@/db/schema";
import { isCreatorDemo } from "@/lib/creator-demo";
import { Shell } from "@/components/shell";
import { ClubBadge, Container } from "@/components/ui";

const profiles: Record<string, string> = {
  "oxygen-gaming": "capitanValorant",
  korvax: "rivalKorvaxVal",
  "melilla-titans": "rivalMelillaVal",
  "atlas-five": "rivalAtlasVal",
};
function login(profile: string, next: string) {
  return "/entrar?" + new URLSearchParams({ perfil: profile, next }).toString();
}
export const dynamic = "force-dynamic";
const snapshotKeys: Record<string, string> = {
  "oxygen-gaming": "oxygen",
  korvax: "korvax",
  "melilla-titans": "melilla",
  "atlas-five": "atlas",
};
function Captures({ photos }: { photos: [string, string][] }) {
  const present = photos.filter(([name]) =>
    existsSync(join(process.cwd(), ".data", "piloto-cuatro", name + ".png")),
  );
  if (!present.length) return null;
  return (
    <details>
      <summary>Ver capturas del ensayo</summary>
      {present.map(([name, label]) => (
        <figure key={name} className="mt-4">
          <figcaption className="mb-1">{label}</figcaption>
          <a href={"/demo/piloto/capturas/" + name + ".png"}>
            <img
              loading="lazy"
              className="w-full rounded-lg"
              src={"/demo/piloto/capturas/" + name + ".png"}
              alt={label + " · ampliar captura"}
            />
          </a>
        </figure>
      ))}
    </details>
  );
}
export const metadata = {
  title: "Piloto cerrado de VALORANT",
  robots: { index: false, follow: false },
};
export default async function Pilot() {
  if (!isCreatorDemo()) notFound();
  const db = getDb();
  const [cup] = await db
    .select()
    .from(tournaments)
    .where(eq(tournaments.slug, "piloto-cuatro-clubes"));
  if (!cup) notFound();
  const roster = await db
    .select({ club: clubs, entry: registrations })
    .from(registrations)
    .innerJoin(clubs, eq(clubs.id, registrations.clubId))
    .where(eq(registrations.tournamentId, cup.id))
    .orderBy(asc(registrations.seed));
  const [incident] = await db
    .select({ id: tickets.id })
    .from(tickets)
    .innerJoin(matches, eq(matches.id, tickets.matchId))
    .where(eq(matches.tournamentId, cup.id))
    .orderBy(desc(tickets.id))
    .limit(1);
  return (
    <Shell>
      <Container className="landing-wrap">
        <header className="feature-panel">
          <div>
            <p className="overline">VALORANT · Demo local · BO3</p>
            <h1>Piloto de cuatro clubes</h1>
            <p>
              {roster.filter((r) => r.entry.checkedInAt).length} de 4 capitanías
              han confirmado asistencia.
            </p>
            <Link
              className="cta"
              href={"/valorant/torneos/" + cup.slug + "?vista=cuadro"}
            >
              Ver el cuadro ↗
            </Link>
          </div>
        </header>
        <section className="hub-panel">
          <h2>Entrar como capitán</h2>
          <p>
            Abre tu aviso en Mi cuenta, revisa los cinco titulares y confirma
            desde Mi equipo.
          </p>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {roster.map(({ club, entry }) => (
              <article key={club.id} className="op-card">
                <ClubBadge tag={club.tag} slug={club.slug} />
                <h3>{club.name}</h3>
                <p>
                  {entry.checkedInAt
                    ? "Asistencia confirmada"
                    : "Pendiente de check-in"}
                </p>
                <Link
                  className="link"
                  href={login(profiles[club.slug], "/cuenta#avisos")}
                >
                  Ver mi aviso ↗
                </Link>
                <Captures
                  photos={(
                    [
                      ["aviso", "Aviso recibido"],
                      ["antes", "Quinteto antes del check-in"],
                      ["despues", "Asistencia confirmada"],
                    ] as const
                  ).map(([suffix, label]) => [
                    snapshotKeys[club.slug] + "-" + suffix,
                    label + " · " + club.name,
                  ])}
                />
              </article>
            ))}
          </div>
        </section>
        <section className="hub-panel">
          <h2>Mesa de organización</h2>
          <p>
            Atiende el reporte desde ADMIN y comprueba su resolución con la
            capitanía antes de dar comienzo a la semifinal.
          </p>
          <Link
            className="cta secondary"
            href={login(
              "organizacion",
              "/admin/soporte" + (incident ? "?ticket=" + incident.id : ""),
            )}
          >
            {incident ? "Abrir expediente #" + incident.id : "Abrir soporte"} ↗
          </Link>
          <Captures
            photos={[
              ["alineaciones", "Quintetos de Oxygen y Atlas confirmados"],
              ["admin-resuelto", "Conversación resuelta por organización"],
            ]}
          />
        </section>
      </Container>
    </Shell>
  );
}
