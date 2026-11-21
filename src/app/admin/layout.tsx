import Link from "next/link";
import { redirect } from "next/navigation";
import { Symbol, Wordmark } from "@/components/ui";
import { currentUser } from "@/lib/auth";
import { can, type Action } from "@/lib/permissions";

export const dynamic = "force-dynamic";
export const metadata = { title: "Panel" };

const NAV: [string, string, Action, string][] = [
  ["/admin", "Pendiente", "panel.access", "Hoy"],
  ["/admin/noticias", "Noticias", "news.edit", "Contenido"],
  ["/admin/banners","Banners de portada","news.publish","Contenido"],
  ["/admin/propuestas", "Propuestas de marcas", "sponsors.edit", "Contenido"],
  ["/admin/patrocinadores", "Patrocinadores", "sponsors.edit", "Contenido"],
  ["/admin/juegos", "Juegos", "games.edit", "Contenido"],
  ["/admin/torneos", "Organizar torneos", "tournaments.edit", "Competición"],
  ["/admin/partidos", "Partidos y reclamaciones", "matches.result", "Competición"],
  ["/admin/clasificacion", "Clasificación y trofeos", "standings.publish", "Competición"],
  ["/admin/normativa", "Normativa", "rules.draft", "Competición"],
  ["/admin/solicitudes","Solicitudes y partners","users.manage","Solo admin"],
  ["/admin/usuarios", "Usuarios y roles", "users.manage", "Solo admin"],
];

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const u = await currentUser();
  if (!u) redirect("/entrar?next=/admin");
  if (!can(u.role, "panel.access")) redirect("/cuenta?error=" + encodeURIComponent("No tienes acceso al panel."));
  const items = NAV.filter(([, , a]) => can(u.role, a));
  const groups = [...new Set(items.map((i) => i[3]))];
  return (
    <div className="flex min-h-screen flex-col">
      <header className="border-b border-line bg-bg-raised">
        <div className="flex min-h-16 flex-wrap items-center gap-x-6 gap-y-2 px-4 py-2 sm:px-8">
          <Link href="/" className="inline-flex items-center gap-2.5 no-underline"><Symbol size={28} /><Wordmark className="text-[19px]" /></Link>
          <span className="rounded-full border border-muted px-3 py-1 text-xs font-semibold tracking-[0.08em]">PANEL</span>
          <div className="flex flex-1 flex-wrap items-center justify-end gap-x-6 gap-y-2">
            <Link href="/" className="link text-[15px]">Ver la web</Link>
            <span className="text-sm text-muted">{u.email} · {u.role === "admin" ? "Admin" : "Staff"}</span>
            <form action="/salir" method="post"><button className="min-h-11 rounded-lg border border-line px-3 text-sm font-semibold">Salir</button></form>
          </div>
        </div>
      </header>
      <div className="flex flex-1 flex-wrap">
        <nav aria-label="Secciones del panel" className="admin-nav flex flex-[1_1_220px] flex-col gap-1 border-r border-line bg-bg-raised px-4 py-6">
          {groups.map((g) => (
            <div key={g} className="flex flex-col gap-1 pb-3">
              <span className="px-3 pb-1 font-mono text-xs uppercase tracking-[0.1em] text-muted">{g}</span>
              {items.filter((i) => i[3] === g).map(([href, label]) => (
                <Link key={href} href={href} className="flex min-h-11 items-center rounded-lg px-3 text-[15px] no-underline hover:bg-surface">{label}</Link>
              ))}
            </div>
          ))}
        </nav>
        <main id="contenido" className="flex min-w-0 flex-[999_1_560px] flex-col gap-7 p-4 sm:p-8">{children}</main>
      </div>
    </div>
  );
}
