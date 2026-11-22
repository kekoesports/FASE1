import {isCreatorDemo,previewRoles,previewPassword} from "@/lib/creator-demo";
import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { Shell } from "@/components/shell";
import { Container, SectionTitle } from "@/components/ui";
import { Flash } from "@/components/flash";
import { getDb } from "@/db";
import { users } from "@/db/schema";
import { verifyPassword } from "@/lib/password";
import { createSession } from "@/lib/auth";

export const metadata = { title: "Entrar",robots:{index:false,follow:false} };

async function login(form: FormData) {
  "use server";
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  const pw = String(form.get("password") ?? "");
  const next = String(form.get("next") || "/cuenta");
  const [u] = await getDb().select().from(users).where(eq(users.email, email));
  if (!u || !verifyPassword(pw, u.passwordHash)) redirect(`/entrar?error=${encodeURIComponent("Correo o contraseña incorrectos.")}&next=${encodeURIComponent(next)}`);
  await createSession(u.id);
  redirect(/^\/(?!\/)[^\\]*$/.test(next) ? next : "/cuenta");
}

export default async function Entrar({ searchParams }: { searchParams: Promise<{ error?: string; next?: string; perfil?: string }> }) {
  const sp = await searchParams;
  const role = isCreatorDemo() && sp.perfil && Object.hasOwn(previewRoles,sp.perfil) ? previewRoles[sp.perfil as keyof typeof previewRoles] : null;
  const field = "min-h-12 rounded-lg border border-line bg-surface px-4 text-ink";
  return (
    <Shell>
      <Container className="flex max-w-[520px] flex-col gap-6 py-16">
        <SectionTitle as="h1">Acceso clubes</SectionTitle>
        <Flash error={sp.error} />{role && <p>Cuenta de demostración · {role.label}. Pulsa Entrar para probar este papel.</p>}
        <form action={login} className="flex flex-col gap-4">
          <input type="hidden" name="next" value={sp.next ?? (role?role.next:"/cuenta")} />
          <label htmlFor="email" className="text-sm text-muted">Correo</label>
          <input id="email" defaultValue={role?role.email:undefined} name="email" type="email" required autoComplete="email" className={field} />
          <label htmlFor="password" className="text-sm text-muted">Contraseña</label>
          <input id="password" defaultValue={role?previewPassword:undefined} name="password" type="password" required autoComplete="current-password" className={field} />
          <button className="mt-2 min-h-12 rounded-lg bg-brand font-semibold text-on-brand">Entrar</button>
        </form>
        <a className="link" href="/alta">Registrar un club</a><a className="link" href="/alta?modo=invitacion">Activar invitación de jugador</a>
        {process.env.FASE1_DEMO === "1" && !isCreatorDemo() && <p className="m-0 text-sm text-muted">Cuentas de demostración: admin@fase1.test / Admin1234! · staff@fase1.test / Staff1234! · vega@fase1.test / Vega1234! (capitán de Atalaya) · noa7@fase1.test / Noa71234!</p>}
      </Container>
    </Shell>
  );
}
