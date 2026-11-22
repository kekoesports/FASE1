import { asc } from "drizzle-orm";
import { redirect } from "next/navigation";
import { getDb } from "@/db";
import { users } from "@/db/schema";
import { Flash } from "@/components/flash";
import { Card } from "@/components/ui";
import { currentUser } from "@/lib/auth";
import { can } from "@/lib/permissions";
import { setRole } from "../actions";
import { SocialReviews } from "./social";

export default async function Usuarios({ searchParams }: { searchParams: Promise<{ ok?: string; error?: string }> }) {
  const u = await currentUser();
  if (!can(u?.role, "users.manage")) redirect("/admin?error=" + encodeURIComponent("Solo un admin gestiona usuarios."));
  const sp = await searchParams;
  const rows = await getDb().select().from(users).orderBy(asc(users.id));
  return (
    <>
      <h1 className="m-0 text-4xl font-extrabold uppercase">Usuarios y roles</h1>
      <Flash ok={sp.ok} error={sp.error} />
      <SocialReviews/>
      <Card className="max-w-[760px] p-0">
        {rows.map((r) => (
          <form key={r.id} action={setRole} className="flex flex-wrap items-center gap-4 border-b border-line px-5 py-3 last:border-0">
            <input type="hidden" name="id" value={r.id} />
            <span className="flex-1">{r.email}</span>
            <label className="sr-only" htmlFor={`role-${r.id}`}>Rol de {r.email}</label>
            <select id={`role-${r.id}`} name="role" defaultValue={r.role} className="min-h-11 rounded-lg border border-line bg-surface-2 px-3 text-ink">
              <option value="player">Jugador</option><option value="staff">Staff</option><option value="admin">Admin</option>
            </select>
            <button className="min-h-11 rounded-lg border border-line px-4 text-sm font-semibold">Guardar</button>
          </form>
        ))}
      </Card>
    </>
  );
}

export const metadata={title:"Usuarios · Panel"};
