import Link from "next/link";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getDb } from "@/db";
import { mesaPolicy } from "@/lib/mesa-policy";
import { currentAgreement, signAgreement } from "@/lib/club-agreement";
import { requireUser } from "@/lib/guard";
import { authenticate } from "@/lib/login";

async function accept(slug: string, tournamentId: number | null, form: FormData) {
  "use server";
  const path = "/clubes/" + encodeURIComponent(slug);
  const user = await requireUser(path);
  let message = "";
  if ((await authenticate(getDb(), user.email, String(form.get("password") ?? ""))) !== user.id) {
    message = "No se pudo confirmar tu identidad. Revisa tu contraseña o recupera el acceso.";
  } else {
    try {
      await signAgreement(getDb(), user.id, slug, String(form.get("signer") ?? ""), String(form.get("version") ?? ""), form.get("accept") === "on");
    } catch (err) {
      message = err instanceof Error && (err.message.startsWith("Revisa el nombre") || err.message.startsWith("Debe firmar")) ? err.message : "No se pudo registrar la firma. Vuelve a intentarlo.";
    }
  }
  revalidatePath(path);
  const query = new URLSearchParams();
  if (tournamentId) query.set("inscripcion", String(tournamentId));
  if (message) query.set("firmaError", message);
  redirect(path + (query.size ? "?" + query : "") + "#normativa-del-club");
}

export async function ClubAgreement({clubId,slug,canSign,canDownload,tournamentId,error}:{clubId:number;slug:string;canSign:boolean;canDownload:boolean;tournamentId:number|null;error?:string}) {
  const receipt = await currentAgreement(getDb(), clubId);
  return <section id="normativa-del-club" className="feature-copy">
    <small>MESA DE CLUBES · VERSIÓN {mesaPolicy.version}</small>
    <h2>Normativa del club</h2>
    <p>{receipt ? "Aceptada el " + receipt.signedAt.toLocaleDateString("es-ES",{timeZone:"Europe/Madrid"}) + " · Justificante " + receipt.id : "Pendiente de firma del club"}</p>
    <p>Las normas de convivencia son obligatorias. La colaboración expresa compromisos compartidos y la guía editorial es voluntaria.</p>
    <p><a className="link" href={mesaPolicy.path} target="_blank" rel="noopener">Leer el documento completo (PDF, 6 páginas) ↗</a></p>
    {error && canSign && <p role="alert">{error}</p>}
    {canSign && !receipt && <form action={accept.bind(null,slug,tournamentId)} className="op-form">
      <input name="version" type="hidden" value={mesaPolicy.sha256}/>
      <label>Nombre y apellidos del representante<input name="signer" autoComplete="name" minLength={3} maxLength={120} required/></label>
      <label>Confirma tu contraseña<input name="password" type="password" autoComplete="current-password" maxLength={128} required/></label>
      <label><input name="accept" type="checkbox" required/> {mesaPolicy.declaration}</label>
      <button className="cta">Firmar la normativa del club</button>
    </form>}
    {receipt && canSign && tournamentId && <p><Link className="cta" href={"/cuenta/inscribir/"+tournamentId}>Continuar inscripción</Link></p>}
    {receipt && canDownload && <a className="link" href={"/api/clubes/"+encodeURIComponent(slug)+"/justificante"}>Descargar justificante</a>}
    {!receipt && !canSign && <p>La firma corresponde a una capitanía adulta autorizada del club.</p>}
    <p><Link className="link" href="/normativa-general">Consultar la normativa general de FASE1 ↗</Link></p>
  </section>;
}

