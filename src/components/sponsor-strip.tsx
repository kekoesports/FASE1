import { isCreatorDemo } from "@/lib/creator-demo";
import { activeSponsors } from "@/lib/queries";
import { Hexagon, AudioLines, Aperture } from "lucide-react";
const examples: Record<string, string[]> = {
  home: ["Vector Lab", "Órbita Audio", "Frame Supply"],
  valorant: ["Prisma Gear", "Axis Audio"],
  "league-of-legends": ["Arcadia Studio", "Orbe Tech"],
  "counter-strike-2": ["Vector Aim", "Grid Hardware"],
};
export async function SponsorStrip({ scope = "home" }: { scope?: string }) {
  const event = scope.includes("/");
  const sponsors = await activeSponsors(scope),
    marks = [Hexagon, AudioLines, Aperture];
  if (event && !sponsors.length) return null;
  return (
    <section className="sponsor-strip">
      <h2 id={event ? "patrocinadores-torneo" : "patrocinadores"}>
        {event ? "Patrocinan este torneo" : "Patrocinadores"}
        {!sponsors.length ? <small>Muestra de diseño</small> : isCreatorDemo() && <small>Patrocinio de ejemplo</small>}
      </h2>
      <div>
        <ul>
          {sponsors.length
            ? sponsors.map((s) => (
                <li key={s.id}>
                  <a href={s.url} rel="sponsored noopener">
                    {s.name}
                  </a>
                </li>
              ))
            : (examples[scope] ?? ["Vector Lab"]).map((name, i) => {
                const Mark = marks[i % 3];
                return (
                  <li key={name}>
                    <Mark size={23} aria-hidden="true" />
                    {name}
                  </li>
                );
              })}
        </ul>
      </div>
    </section>
  );
}
