import Link from "next/link";
import { redirect } from "next/navigation";
import { MessageSquareText } from "lucide-react";
import { getDb } from "@/db";
import { currentUser, type CurrentUser } from "@/lib/auth";
import { admitted } from "@/lib/membership";
import { leaveSignature, moderateSignature, readSignatures } from "@/lib/guestbook";
import { fmtDate } from "@/lib/format";

export async function Guestbook({nick,id,viewer,page,notice}:{nick:string;id:number;viewer:CurrentUser|null;page:number;notice?:string}) {
  const owner=viewer?.player?.id===id;
  const messages=["Escribe entre 3 y 160 caracteres de texto respetuoso, sin enlaces ni imágenes.","Esta cuenta no puede firmar este perfil.","Ya has enviado cinco firmas en las últimas 24 horas.","Firma enviada para aprobación.","Ya has enviado una firma a este perfil.","Inicia sesión para firmar.","Firma actualizada.","No se pudo actualizar la firma."];
  const safeNotice=notice && messages.includes(notice)?notice:null;
  const path="/jugadores/"+encodeURIComponent(nick);
  const [published,queue,canWrite]=await Promise.all([readSignatures(getDb(),id,"approved",(page-1)*10),
    owner?readSignatures(getDb(),id,"pending"):[],viewer?.player && !viewer.player.isMinor && !owner?admitted(getDb(),viewer.id):false]);
  async function submit(form:FormData) {
    "use server";
    const actor=await currentUser();
    const result=actor?await leaveSignature(getDb(),actor.id,nick,form.get("firma")):"Inicia sesión para firmar.";
    redirect(path+"?avisoFirma="+encodeURIComponent(result)+"#firmas");
  }
  async function moderate(form:FormData) {
    "use server";
    const actor=await currentUser();
    const ok=actor && await moderateSignature(getDb(),actor.id,nick,Number(form.get("id")),String(form.get("decision")));
    redirect(path+"?avisoFirma="+encodeURIComponent(ok?"Firma actualizada.":"No se pudo actualizar la firma.")+"#firmas");
  }
  return <section className="guestbook" id="firmas"><header><MessageSquareText/><h2>Libro de firmas</h2></header>
    {safeNotice && <p role="status">{safeNotice}</p>}
    {owner && queue.length>0 && <div className="signature-queue"><h3>Pendientes de tu aprobación</h3>{queue.slice(0,10).map(s=><article key={s.id}><strong>{s.nick}</strong><p>{s.message}</p>
      <form action={moderate}><input type="hidden" name="id" value={s.id}/><button name="decision" value="approved">Aprobar</button><button name="decision" value="hidden">Descartar</button></form></article>)}{queue.length>10&&<p>Hay más firmas en espera. Aparecerán al revisar estas diez.</p>}</div>}
    {published.length?<ul>{published.slice(0,10).map(s=><li key={s.id}><Link href={"/jugadores/"+encodeURIComponent(s.nick)}>{s.nick}</Link><small>{fmtDate(s.date)}</small><p>{s.message}</p>
      {owner&&<form action={moderate}><input type="hidden" name="id" value={s.id}/><button name="decision" value="hidden">Retirar firma</button></form>}</li>)}</ul>:<p>Todavía no hay firmas publicadas en esta página.</p>}
    {(page>1||published.length>10)&&<nav>{page>1&&<Link href={path+"?paginaFirmas="+(page-1)+"#firmas"}>Anteriores</Link>} {published.length>10&&<Link href={path+"?paginaFirmas="+(page+1)+"#firmas"}>Siguientes</Link>}</nav>}
    {canWrite?<form action={submit} className="signature-compose"><label htmlFor="firma">Deja tu firma</label>
      <textarea name="firma" id="firma" required minLength={3} maxLength={160} rows={2} placeholder="Buen partido, nos vemos en el próximo Open."/>
      <small>Solo texto, hasta 160 caracteres. {nick} revisará tu firma antes de publicarla.</small><button>Enviar firma</button></form>:
      !viewer?<Link className="link" href={"/entrar?next="+encodeURIComponent(path+"#firmas")}>Accede como miembro para firmar ↗</Link>:null}
  </section>;
}
