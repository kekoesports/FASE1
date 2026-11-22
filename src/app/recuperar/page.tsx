import Link from "next/link";
import {headers} from "next/headers";
import {redirect} from "next/navigation";
import {Shell} from "@/components/shell";
import {Container} from "@/components/ui";
import {Flash} from "@/components/flash";
import {getDb} from "@/db";
import {changePassword,requestReset} from "@/lib/recovery";
export const metadata={title:"Recuperar acceso",robots:{index:false,follow:false},referrer:"no-referrer" as const};
async function submit(f:FormData){
  "use server";
  const raw=String(f.get("token")??"");
  if(raw){
    if(await changePassword(getDb(),raw,String(f.get("pw")??"")))redirect("/recuperar?cambiada=1");
    redirect("/recuperar?invalido=1");
  }
  const h=await headers();
  const header=process.env.RESET_TRUSTED_IP_HEADER;
  const ip=header?h.get(header)?.trim().slice(0,80):null;
  const email=String(f.get("email")??"").trim().slice(0,200);
  if(email.includes("@"))await requestReset(getDb(),email,ip||"sin-proxy");
  redirect("/recuperar?enviado=1");
}
export default async function Recovery({searchParams}:{searchParams:Promise<{token?:string;enviado?:string;cambiada?:string;invalido?:string}>}){
  const q=await searchParams;
  return <Shell><Container className="landing-wrap"><h1 className="display-title">Recuperar acceso</h1>
    <Flash ok={q.enviado?"Si el correo existe, te hemos enviado un enlace.":q.cambiada?"Contraseña actualizada. Entra con la nueva contraseña.":undefined} error={q.invalido?"El enlace ha caducado o ya se ha usado. Solicita otro.":undefined}/>
    {!q.enviado&&!q.cambiada&&<form action={submit} className="op-form">
    {q.token?<><input type="hidden" name="token" value={q.token}/><label>Nueva contraseña (mínimo 10 caracteres)<input name="pw" type="password" minLength={10} maxLength={128} autoComplete="new-password" required/></label></>:<label>Correo de tu cuenta<input type="email" name="email" required maxLength={200} autoComplete="email"/></label>}
    <button className="cta">{q.token?"Guardar contraseña":"Enviar enlace de recuperación"}</button></form>}
    <Link className="link" href="/entrar">Volver al acceso</Link></Container></Shell>;
}
