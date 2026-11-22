import { isCreatorDemo } from "@/lib/creator-demo";
import { activeSponsors } from "@/lib/queries";
import { Pause, Play, Sparkle } from "lucide-react";
const samples: Record<string, string[]> = {
  valorant: ["Prisma Gear", "Axis Audio"],
  "league-of-legends": ["Arcadia Studio", "Orbe Tech"],
  "counter-strike-2": ["Vector Aim", "Grid Hardware"],
};
export async function SponsorStrip({ scope = "home" }: { scope?: string }) {
  const event = scope.includes("/");
  const sponsors = await activeSponsors(scope);
  if (event && !sponsors.length) return null;
  const names = sponsors.length
    ? sponsors.map(({ name, url }) => ({ name, url }))
    : (samples[scope] ?? []).map((name) => ({ name, url: "" }));
  if (!names.length) return null;
  const marks = names.map(({ name, url }) => ({
    name,
    url,
    social: name.toUpperCase() === "SOCIALPRO",
  }));
  const items = (duplicate: boolean) =>
    marks.map((m, i) => {
      const mark = m.name.trim().toLowerCase()==="mesa de clubes" ? <img src="/patrocinio/mesa-de-clubes.png" alt={m.name}/> : m.social ? (
        <img src="/patrocinio/socialpro.webp" alt={m.name} />
      ) : (
        <>{m.name}</>
      );
      return (
        <li key={i}>
          <Sparkle size={14} aria-hidden="true" />
          {m.url ? (
            <a
              href={m.url}
              tabIndex={duplicate ? -1 : undefined}
              rel="sponsored noopener"
            >
              {mark}
            </a>
          ) : (
            <span>{mark}</span>
          )}
        </li>
      );
    });
  return (
    <section className="sponsor-strip sponsor-ticker" aria-labelledby={event ? "patrocinadores-torneo" : "patrocinadores"}>
      <div className="ticker-caption">
        <h2 id={event ? "patrocinadores-torneo" : "patrocinadores"}>
          {event ? "Patrocinan este torneo" : "Patrocinadores"}
        </h2>
        {(!sponsors.length || isCreatorDemo()) && (
          <small>Patrocinio de ejemplo</small>
        )}
      </div>
      <div className="ticker-window">
        <div className="ticker-belt">
          {[false, true].map((copy) => (
            <div
              className="ticker-lap"
              key={String(copy)}
              aria-hidden={copy || undefined}
            >
              {Array.from(
                { length: Math.max(1, Math.ceil(6 / marks.length)) },
                (_, i) => (
                  <ul
                    className="ticker-group"
                    key={i}
                    aria-hidden={copy || i > 0 || undefined}
                  >
                    {items(copy || i > 0)}
                  </ul>
                ),
              )}
            </div>
          ))}
        </div>
      </div>
      <label className="ticker-control">
        <input
          type="checkbox"
          aria-label="Pausar movimiento de patrocinadores"
        />
        <Pause className="stop-icon" size={16} />
        <Play className="start-icon" size={16} />
      </label>
    </section>
  );
}
