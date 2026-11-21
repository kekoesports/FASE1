"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
type Item = { href: string; label: string; group: string };
export function AdminNavigation({ items }: { items: Item[] }) {
  const pathname = usePathname();
  const router = useRouter();
  const current = items.find(
    (i) =>
      i.href === pathname ||
      (i.href !== "/admin" && pathname.startsWith(i.href + "/")),
  );
  const groups = [...new Set(items.map((i) => i.group))];
  return (
    <nav aria-label="Secciones del panel" className="crm-navigation">
      <label className="crm-nav-select">
        Sección del panel
        <select
          value={current?.href || "/admin"}
          onChange={(e) => router.push(e.target.value)}
        >
          {groups.map((g) => (
            <optgroup label={g} key={g}>
              {items
                .filter((i) => i.group === g)
                .map((i) => (
                  <option key={i.href} value={i.href}>
                    {i.label}
                  </option>
                ))}
            </optgroup>
          ))}
        </select>
      </label>
      <div className="crm-nav-desktop">
        {groups.map((g) => (
          <div key={g}>
            <p>{g}</p>
            {items
              .filter((i) => i.group === g)
              .map((i) => (
                <Link
                  key={i.href}
                  href={i.href}
                  aria-current={i === current ? "page" : undefined}
                >
                  {i.label}
                </Link>
              ))}
          </div>
        ))}
      </div>
    </nav>
  );
}
