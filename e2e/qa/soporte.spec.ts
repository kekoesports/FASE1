import {test,expect,type Page} from "@playwright/test";
import {randomUUID} from "node:crypto";
async function signIn(p:Page,email:string,password:string,next:string){
 await p.goto("/entrar?next="+encodeURIComponent(next));await p.getByLabel("Correo").fill(email);await p.getByLabel("Contraseña").fill(password);await p.getByRole("button",{name:"Entrar",exact:true}).click();
 await expect(p.getByRole("heading",{name:next==="/cuenta"?"Mi cuenta":/soporte|KEKO|Atención/i}).first()).toBeVisible();
}
test("Vega abre un expediente desde la cuenta, Staff contesta y lo cierra",async({page,browser},info)=>{
 const title="Consulta de convocatoria "+randomUUID().slice(0,8);page.setDefaultTimeout(10000);
 await signIn(page,"vega@fase1.test","Vega1234!","/cuenta");await page.getByRole("button",{name:/Agente KEKO · Pedir ayuda/}).click();
 const desk=page.getByRole("region",{name:"Agente KEKO"});await desk.getByRole("button",{name:/Expedientes/}).click();await desk.getByRole("button",{name:"Abrir reporte"}).click();
 await desk.getByLabel("Asunto").fill(title);await desk.getByLabel("Descripción").fill("Necesito confirmar la convocatoria de cinco antes del turno de juego.");await desk.locator("input[type=file]").setInputFiles({name:"acta-qa.png",mimeType:"image/png",buffer:await page.screenshot()});await desk.getByRole("button",{name:"Enviar reporte"}).click();await expect(desk.getByRole("heading",{name:title})).toBeVisible();
 const staff=await browser.newPage({baseURL:new URL(page.url()).origin,ignoreHTTPSErrors:true,viewport:page.viewportSize()!});
 try{
 await signIn(staff,"staff@fase1.test","Staff1234!","/admin/soporte");const queue=staff.getByRole("region",{name:"Agente KEKO"}).first();
 await queue.getByRole("button",{name:/Expedientes/}).click();await queue.getByRole("button",{name:new RegExp(title)}).click();
 const proof=queue.getByRole("link",{name:/Ver captura del reporte/});await expect(proof).toBeVisible();const target=await proof.getAttribute("href");const res=await staff.request.get(target!);expect(res.status()).toBe(200);expect(res.headers()["content-type"]).toContain("image/webp");
 const anon=await browser.newContext({baseURL:new URL(page.url()).origin,ignoreHTTPSErrors:true});try{expect((await anon.request.get(target!)).status()).toBe(404);}finally{await anon.close();}
 await queue.getByLabel("Respuesta").fill("Abre la sala del partido y confirma cinco titulares.");await queue.getByRole("button",{name:"Enviar respuesta"}).click();await expect(queue.getByText("Abre la sala del partido y confirma cinco titulares.",{exact:true})).toBeVisible();
 await queue.getByRole("button",{name:"Resolver ticket"}).click();await expect(queue.getByRole("button",{name:"Reabrir expediente"})).toBeVisible();
 await expect(desk.getByText("Abre la sala del partido y confirma cinco titulares.",{exact:true})).toBeVisible({timeout:18000});
 await desk.screenshot({path:"docs/qa/correcciones/pruebas/"+info.project.name+"-ticket.png"});
 }finally{await staff.close();}
});
test("Jugador sin club encuentra la candidatura y el alta por invitación",async({page},info)=>{
 page.setDefaultTimeout(10000);await page.goto("/");if(await page.getByRole("button",{name:/menú/i}).isVisible())await page.getByRole("button",{name:/menú/i}).click();await page.locator("header").getByRole("link",{name:/Clubes/i,exact:true}).first().click();
 await page.waitForURL(u=>u.pathname==="/clubes");const c=page.locator('main a[href="/clubes/atalaya-esports"]:visible').first();await c.click();
 await expect(page.locator("main")).toContainText(/candidatura|contactar|solicitud|aplica|presenta/i);
 await page.goto("/entrar");await page.getByRole("link",{name:/Activar invitación de jugador/}).click();
 await page.getByLabel(/Correo/).fill("marcoqa@example.test");const pw=page.locator("input[name=pw]");await pw.fill("corta");
 expect(await pw.evaluate((n:HTMLInputElement)=>n.validity.tooShort)).toBe(true);
 await page.goto("/jugadores/NoaQA");await expect(page.getByRole("main")).not.toContainText("@example.test");
 const sitemap=await page.request.get("/sitemap.xml");expect(sitemap.status()).toBe(200);
 await page.goto("/entrar");await page.getByLabel("Correo").fill("nadie-"+info.project.name+"@example.test");await page.getByLabel("Contraseña").fill("DatoFicticio123!");await page.getByRole("button",{name:"Entrar",exact:true}).click();
 await expect(page.getByRole("alert").filter({hasText:/incorrect/})).toBeVisible();
 await page.screenshot({path:"docs/qa/correcciones/pruebas/"+info.project.name+"-acceso-fallido.png"});
});
