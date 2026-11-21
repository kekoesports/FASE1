import { isCreatorDemo } from "@/lib/creator-demo";
import Link from "next/link";
import { asc, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { games } from "@/db/schema";
import { currentUser } from "@/lib/auth";
import { can } from "@/lib/permissions";
import { Container, Logo, Symbol, Wordmark, DemoNote } from "./ui";

export async function visibleGames() {
  return getDb()
    .select()
    .from(games)
    .where(eq(games.visible, true))
    .orderBy(asc(games.sort));
}

export async function Header({ active }: { active?: string }) {
  const [gs, user] = await Promise.all([visibleGames(), currentUser()]);
  const item = (href: string, label: string, key: string) => (
    <Link
      key={key}
      href={href}
      aria-current={active === key ? "page" : undefined}
      className={`border-b-2 py-2.5 text-[15px] font-semibold no-underline ${active === key ? "border-[var(--accent)] text-ink" : "border-transparent text-muted hover:text-ink"}`}
    >
      {label}
    </Link>
  );
  return (
    <header className="site-head border-b border-line">
      <Container className="flex min-h-[76px] flex-wrap items-center gap-x-10 gap-y-3 py-3">
        <Logo />
        <nav
          aria-label="Principal"
          className="flex flex-1 flex-wrap gap-x-7 gap-y-1"
        >
          {gs.map((g) => item(`/${g.slug}`, g.name, g.slug))}
          {item("/noticias", "Noticias", "noticias")}
          {item("/creadores", "Creadores", "creadores")}
          {item("/clubes", "Clubes", "clubes")}
        </nav>
        <div className="flex items-center gap-3">
          {user && can(user.role, "panel.access") && (
            <Link href="/admin" className="link text-[15px]">
              Panel
            </Link>
          )}
          <Link
            href={user ? "/cuenta" : "/entrar"}
            className="inline-flex min-h-11 items-center rounded-lg border border-ink px-4 text-[15px] font-semibold no-underline hover:bg-ink hover:text-bg"
          >
            {user ? (user.player?.nick ?? "Mi cuenta") : "Acceso clubes"}
          </Link>
        </div>
      </Container>
    </header>
  );
}

export async function Footer() {
  const gs = await visibleGames();
  const groups = [
    { title: "Circuitos", items: gs.map((g) => [g.name, "/" + g.slug]) },
    {
      title: "Comunidad",
      items: [
        ["Clubes", "/clubes"],
        ["Jugadores", "/jugadores"],
        ["Organizar como creador", "/creadores"],
        ["Noticias", "/noticias"],
      ],
    },
    {
      title: "Organización",
      items: [
        ["Normativa general", "/normativa-general"],
        ["Código de convivencia", "/convivencia"],
        ["Contacto", "/contacto"],
      ],
    },
  ];
  return (
    <footer className="circuit-footer">
      <Container>
        <div className="footer-main">
          <div className="footer-brand">
            <Logo />
            <p>Competición por equipos.</p>
            <Link href="/equipo" className="link">
              Entra con tu equipo ↗
            </Link>
          </div>
          {groups.map((g) => (
            <nav aria-label={g.title + " en el pie"} key={g.title}>
              <h2>{g.title}</h2>
              {g.items.map(([label, url]) => (
                <Link href={url} key={url}>
                  {label}
                </Link>
              ))}
            </nav>
          ))}
        </div>
        <div className="footer-base">
          <span>FASE1 · Circuito de esports</span>
          {isCreatorDemo() ? (
            <Link href="/demo/creadores">Recorrido de demostración ↗</Link>
          ) : (
            <DemoNote />
          )}
          <a href="#contenido">Volver arriba ↑</a>
        </div>
      </Container>
    </footer>
  );
}
