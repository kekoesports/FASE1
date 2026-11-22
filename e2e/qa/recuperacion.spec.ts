import {test,expect} from "@playwright/test";
import {execFileSync} from "node:child_process";
import {randomUUID} from "node:crypto";
import postgres from "postgres";
import {hashPassword} from "../../src/lib/password";

test("Una capitanía recupera el acceso desde un ticket y la sesión anterior caduca",async({page,browser})=>{
 const d=postgres(process.env.DATABASE_URL!,{max:1});const tag=randomUUID().slice(0,8),email="cap-"+tag+"@example.test",original="PilotoAnterior123!",pw="RecuperadoPiloto123!";
 const member=await browser.newPage({baseURL:new URL(test.info().project.use.baseURL!).origin,ignoreHTTPSErrors:true});
 try{
  const owner=await d.begin(async q=>{
   const [u]=await q`insert into users(email,password_hash) values(${email},${hashPassword(original)}) returning id`;
   const [p]=await q`insert into players(user_id,nick) values(${u.id},${"cap"+tag}) returning id`;
   const [c]=await q`insert into clubs(name,slug,tag,admission) values(${"Cantera "+tag},${"cantera-"+tag},'CQA','approved') returning id`;
   await q`insert into club_members(club_id,player_id,game_id,role) select ${c.id},${p.id},id,'captain' from games where slug='valorant'`;
   const [t]=await q`insert into tickets(owner,club_id,category,subject) values(${u.id},${c.id},'acceso','Recuperar mi cuenta de capitanía') returning id`;return {id:u.id,ticket:t.id};
  });
  async function enter(p:typeof page,mail:string,key:string,next:string){await p.goto("/entrar?next="+encodeURIComponent(next));await p.getByLabel("Correo").fill(mail);await p.getByLabel("Contraseña").fill(key);await p.getByRole("button",{name:"Entrar",exact:true}).click();await p.waitForURL(u=>u.pathname===next);}
  await enter(member,email,original,"/cuenta");
  await enter(page,"staff@fase1.test","Staff1234!","/admin/soporte");
  await page.getByText("Recuperar acceso de una capitanía",{exact:true}).click();await page.getByLabel("Número de ticket de la capitanía").fill(String(owner.ticket));
  await page.getByRole("button",{name:"Enviar enlace al correo registrado"}).click();await expect(page.getByText(/Enlace encolado para el correo registrado/)).toBeVisible();
  expect((await d`select id from audit_log where action='assisted_reset' and entity_id=${owner.ticket}`).length).toBe(1);
  const [row]=await d`select id from password_resets where user_id=${owner.id}`;
  const receipt=execFileSync(process.execPath,["--import","tsx","e2e/qa/correo-local.ts",row.id],{encoding:"utf8"}).trim();
  const raw=new URL(receipt.split(" ").at(-1)!).searchParams.get("token");expect(Boolean(raw)).toBe(true);
  await page.context().clearCookies();await page.goto("/recuperar?token="+raw);await page.getByLabel(/Nueva contraseña/).fill(pw);await page.getByRole("button",{name:"Guardar contraseña"}).click();
  await expect(page.getByText(/Contraseña actualizada/)).toBeVisible();
  await member.goto("/cuenta");await expect(member.getByLabel("Contraseña")).toBeVisible();await enter(member,email,pw,"/cuenta");
  for(const address of [email,"desconocido-"+tag+"@example.test"]){await page.goto("/recuperar");await page.getByLabel("Correo de tu cuenta").fill(address);await page.getByRole("button",{name:"Enviar enlace de recuperación"}).click();await expect(page.getByText("Si el correo existe, te hemos enviado un enlace.")).toBeVisible();}
 }finally{await member.close();await d.end();}
});
