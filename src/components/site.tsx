import Link from "next/link";
import { asc, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { games } from "@/db/schema";
import { currentUser } from "@/lib/auth";
import { can } from "@/lib/permissions";
import { Container, Logo, Symbol, Wordmark, DemoNote } from "./ui";

export async function visibleGames() {
  return getDb().select().from(games).where(eq(games.visible, true)).orderBy(asc(games.sort));
}

export async function Header({ active }: { active?: string }) {
  const [gs, user] = await Promise.all([visibleGames(), currentUser()]);
  const item = (href: string, label: string, key: string) => (
    <Link key={key} href={href} aria-current={active === key ? "page" : undefined}
      className={`border-b-2 py-2.5 text-[15px] font-semibold no-underline ${active === key ? "border-[var(--accent)] text-ink" : "border-transparent text-muted hover:text-ink"}`}>
      {label}
    </Link>
  );
  return (
    <header className="site-head border-b border-line">
      <Container className="flex min-h-[76px] flex-wrap items-center gap-x-10 gap-y-3 py-3">
        <Logo />
        <nav aria-label="Principal" className="flex flex-1 flex-wrap gap-x-7 gap-y-1">
          {gs.map((g) => item(`/${g.slug}`, g.name, g.slug))}
          {item("/noticias", "Noticias", "noticias")}
          {item("/estadisticas","Estadísticas","estadisticas")}
          {item("/creadores","Creadores","creadores")}
          {item("/clubes", "Clubes", "clubes")}
        </nav>
        <div className="flex items-center gap-3">
          {user && can(user.role, "panel.access") && <Link href="/admin" className="link text-[15px]">Panel</Link>}
          <Link href={user ? "/cuenta" : "/entrar"} className="inline-flex min-h-11 items-center rounded-lg border border-ink px-4 text-[15px] font-semibold no-underline hover:bg-ink hover:text-bg">
            {user ? (user.player?.nick ?? "Mi cuenta") : "Acceso clubes"}
          </Link>
        </div>
      </Container>
    </header>
  );
}

export function Footer() {
  return (
    <footer className="mt-auto border-t border-line bg-bg-raised">
      <Container className="flex flex-wrap items-center justify-between gap-x-10 gap-y-4 py-8">
        <span className="inline-flex items-center gap-2.5"><Symbol size={26} /><Wordmark className="text-lg" /></span>
        <nav aria-label="Pie" className="flex flex-wrap gap-x-7 gap-y-2 text-sm text-muted">
          <Link href="/jugadores" className="hover:text-ink">Jugadores</Link>
          <Link href="/normativa-general" className="hover:text-ink">Normativa general</Link>
          <Link href="/convivencia" className="hover:text-ink">Código de convivencia</Link>
          <Link href="/contacto" className="hover:text-ink">Contacto</Link>
        </nav>
        <DemoNote />
      </Container>
    </footer>
  );
}
