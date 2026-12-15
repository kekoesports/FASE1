import {AdminArbitrationAlert} from "@/components/admin-arbitration-alert";
import { AdminNavigation } from "@/components/admin-navigation";
import "./panel.css";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Logo } from "@/components/ui";
import { currentUser } from "@/lib/auth";
import { can, type Action } from "@/lib/permissions";

export const dynamic = "force-dynamic";
export const metadata = { title: "Panel",robots:{index:false,follow:false} };

const NAV: [string, string, Action, string][] = [
  ["/admin", "Pendiente", "panel.access", "Hoy"],
  ["/admin/noticias", "Noticias", "news.edit", "Contenido"],
  ["/admin/banners","Banners de portada","news.publish","Contenido"],
  ["/admin/propuestas", "Bandeja de contacto", "sponsors.edit", "Contenido"],
  ["/admin/patrocinadores", "Patrocinadores", "sponsors.edit", "Contenido"],
  ["/admin/juegos", "Juegos", "games.edit", "Contenido"],
  ["/admin/emisiones","Emisiones en directo","tournaments.edit","Contenido"],
  ["/admin/mcp","Consulta de arbitraje","users.manage","Competición"],
  ["/admin/torneos", "Organizar torneos", "tournaments.edit", "Competición"],
  ["/admin/soporte","Agente KEKO","disputes.resolve","Competición"],
  ["/admin/partidos", "Partidos y reclamaciones", "matches.result", "Competición"],
  ["/admin/clasificacion", "Clasificación y trofeos", "standings.publish", "Competición"],
  ["/admin/normativa", "Normativa", "rules.draft", "Competición"],
  ["/admin/servidores","Servidores de CS2","matches.result","Competición"],
  ["/admin/sistema","Estado del sistema","users.manage","Solo admin"],
  ["/admin/recompensas","Canjes y recompensas","users.manage","Solo admin"],
  ["/admin/comunidades","Propuestas de comunidad","users.manage","Solo admin"],
  ["/admin/creadores-invitados","Invitar streamers","users.manage","Solo admin"],
  ["/admin/accesos","Acceso de miembros","users.manage","Solo admin"],
  ["/admin/solicitudes","Solicitudes y partners","users.manage","Solo admin"],
  ["/admin/usuarios", "Usuarios y roles", "users.manage", "Solo admin"],
];

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const u = await currentUser();
  if (!u) redirect("/entrar?next=/admin");
  if (!can(u.role, "panel.access")) redirect("/cuenta?error=" + encodeURIComponent("No tienes acceso al panel."));
  const items = NAV.filter(([, , a]) => can(u.role, a));
  return (
    <div className="flex min-h-screen flex-col">
      <header className="border-b border-line bg-bg-raised">
        <div className="flex min-h-16 flex-wrap items-center gap-x-6 gap-y-2 px-4 py-2 sm:px-8">
          <Logo />
          <span className="rounded-full border border-muted px-3 py-1 text-xs font-semibold tracking-[0.08em]">PANEL</span>
          <div className="flex flex-1 flex-wrap items-center justify-end gap-x-6 gap-y-2">
            {can(u.role,"disputes.resolve") && <AdminArbitrationAlert userId={u.id}/>}
            <Link href="/" className="link text-[15px]">Ver la web</Link>
            <span className="text-sm text-muted">{u.email} · {u.role === "admin" ? "Admin" : "Staff"}</span>
            <form action="/salir" method="post"><button className="min-h-11 rounded-lg border border-line px-3 text-sm font-semibold">Salir</button></form>
          </div>
        </div>
      </header>
      <div className="flex flex-1 flex-wrap">
        <AdminNavigation items={items.map(([href,label,,group])=>({href,label,group}))}/>
        <main id="contenido" className="flex min-w-0 flex-[999_1_560px] flex-col gap-7 p-4 sm:p-8">{children}</main>
      </div>
    </div>
  );
}
