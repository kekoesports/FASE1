import {foundationDate,madridToday} from "@/lib/foundation-date";
import { currentUser } from "@/lib/auth";
import { join } from "@/app/equipo/actions";
import { redirect } from "next/navigation";
import Link from "next/link";
import { z } from "zod";
import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { games } from "@/db/schema";
import { Container } from "@/components/ui";
import { Shell } from "@/components/shell";
import { createSession } from "@/lib/auth";
import { onboard } from "@/lib/club-access";
import { back } from "@/lib/guard";
import { DomainError } from "@/lib/competition";
export const metadata = {
  title: "Acceso de clubes y plantilla",
  robots:{index:false,follow:false},
  referrer: "no-referrer" as const,
};
const identity = z.object({
  email: z
    .email()
    .max(200)
    .transform((s) => s.toLowerCase()),
  nick: z.string().trim().min(2).max(40),
  pw: z.string().min(10).max(128),
});
const clubData = z.object({
  foundedOn: foundationDate,
  name: z.string().trim().min(2).max(80),
  tag: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z0-9]{2,5}$/),
  game: z.coerce.number().int().positive(),
  application: z.string().trim().min(15).max(1200),
});
async function signup(f: FormData) {
  "use server";
  const token = String(f.get("invite") ?? "").trim(),
    guest = f.get("mode") === "invitation",
    path = guest ? "/alta?modo=invitacion" : "/alta";
  const form = Object.fromEntries(f);
  const person = identity.safeParse(form),
    club = clubData.safeParse(form);
  if (!person.success)
    back(
      path,
      "error",
      "Revisa correo, nick y contraseña (mínimo diez caracteres).",
    );
  if (guest && !/^[a-f0-9]{32}$/.test(token))
    back(path, "error", "Introduce la invitación de tu club.");
  if (!guest && !foundationDate.safeParse(form.foundedOn).success) back(path,"error","Indica una fecha de fundación válida hasta hoy.");
  if (!guest && !club.success)
    back(
      path,
      "error",
      "Completa el nombre, las siglas, el juego y la presentación del club.",
    );
  let id: number;
  try {
    id = await onboard(
      getDb(),
      { ...person.data, minor: f.has("minor") },
      guest ? { kind: "invitation", token } : { kind: "club", ...club.data! },
    );
  } catch (e) {
    if (e instanceof DomainError) back(path, "error", e.message);
    throw e;
  }
  await createSession(id);
  redirect("/equipo");
}
export default async function Alta({
  searchParams,
}: {
  searchParams: Promise<{ invite?: string; modo?: string; error?: string }>;
}) {
  const sp = await searchParams,
    guest = sp.modo === "invitacion" || !!sp.invite;
  const account = guest ? await currentUser() : null;
  if (guest && account?.player)
    return (
      <Shell>
        <Container className="landing-wrap">
          <h1 className="display-title">Aceptar invitación</h1>
          <p>Entras con {account.email}.</p>
          <form action={join} className="op-form">
            <label>
              Código del club
              <input required name="token" defaultValue={sp.invite} />
            </label>
            <small className="full">Organización gestiona el alta, las invitaciones y la participación. <a className="link" href="/privacidad">Privacidad ↗</a></small>
          <button className="cta">Unirme al equipo</button>
          </form>
        </Container>
      </Shell>
    );
  const gs = guest
    ? []
    : await getDb().select().from(games).where(eq(games.visible, true));
  return (
    <Shell>
      <Container className="landing-wrap club-signup">
        <header className="signup-intro">
          <div>
            <p className="overline">Admisión de clubes</p>
            <h1 className="display-title">
              {guest ? "Activar mi invitación" : "Registrar mi club"}.
            </h1>
            <p>
              {guest
                ? "Usa el código de tu capitán y el correo al que va dirigida la invitación."
                : "El responsable presenta el club a organización. Una vez admitido, podrá invitar a su plantilla."}
            </p>
            <Link
              className="link"
              href={guest ? "/alta" : "/alta?modo=invitacion"}
            >
              {guest
                ? "Represento a un club"
                : "Tengo una invitación de jugador"}{" "}
              ↗
            </Link>
          </div>
        </header>
        <form action={signup} className="op-form signup-form">
          <h2>{guest ? "Datos de la invitación" : "Datos del club"}</h2>
          <input
            type="hidden"
            name="mode"
            value={guest ? "invitation" : "club"}
          />
          {sp.error && <p role="alert">{sp.error}</p>}
          {guest ? (
            <label>
              Código del club
              <input
                name="invite"
                required
                pattern="[a-f0-9]{32}"
                defaultValue={sp.invite}
              />
            </label>
          ) : (
            <>
              <label>
                Nombre del club
                <input name="name" required minLength={2} maxLength={80} />
              </label>
              <label>
                Fecha de fundación
                <input name="foundedOn" type="date" required max={madridToday()}/>
              </label>
              <label>
                Siglas
                <input name="tag" required minLength={2} maxLength={5} />
              </label>
              <label>
                Juego principal
                <select name="game">
                  {gs.map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="full">
                Presentación del equipo
                <textarea
                  name="application"
                  required
                  minLength={15}
                  maxLength={1200}
                />
              </label>
              <h2>Responsable del club</h2>
            </>
          )}
          <label>
            Nick
            <input name="nick" minLength={2} maxLength={40} required />
          </label>
          <label>
            Correo
            <input name="email" type="email" autoComplete="email" required />
          </label>
          <label>
            Contraseña (mínimo 10 caracteres)
            <input
              name="pw"
              type="password"
              minLength={10}
              maxLength={128}
              autoComplete="new-password"
              required
            />
          </label>
          <label>
            <span>
              <input name="minor" type="checkbox" /> Soy menor de edad
            </span>
          </label>
          <button className="cta">
            {guest ? "Activar cuenta y unirme" : "Registrar club"}
          </button>
        </form>
        {guest && (
          <Link
            className="link"
            href={
              "/entrar?next=" +
              encodeURIComponent(
                "/alta?modo=invitacion" +
                  (sp.invite ? "&invite=" + encodeURIComponent(sp.invite) : ""),
              )
            }
          >
            Ya tengo cuenta: entrar para aceptar el código ↗
          </Link>
        )}
      </Container>
    </Shell>
  );
}
