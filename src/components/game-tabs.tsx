"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const TABS = [
  ["general", "General"],
  ["normativa", "Normativa"],
  ["clasificacion", "Clasificación"],
  ["calendario", "Calendario"],
  ["estadisticas", "Estadísticas"],
  ["actualizaciones", "Parches"],
] as const;

export function GameTabs({ slug, name }: { slug: string; name: string }) {
  const path = usePathname();
  return (
    <nav
      aria-label={`Secciones de ${name}`}
      className="sticky top-0 z-10 border-b border-line bg-bg-raised/95 backdrop-blur"
    >
      <div className="mx-auto flex max-w-[1280px] flex-wrap gap-x-9 px-4 sm:px-8">
        {TABS.map(([s, l]) => {
          const active =
            (s === "general" && (path === "/" + slug || path?.startsWith("/"+slug+"/torneos/"))) ||
            path?.startsWith(`/${slug}/${s}`);
          return (
            <Link
              key={s}
              href={s==="general"?"/"+slug:`/${slug}/${s}`}
              aria-current={active ? "page" : undefined}
              className={`inline-flex min-h-16 items-center border-b-[3px] text-base font-extrabold uppercase tracking-[0.06em] no-underline ${active ? "border-[var(--accent)] text-ink" : "border-transparent text-muted hover:text-ink"}`}
            >
              {l}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
