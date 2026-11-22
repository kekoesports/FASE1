import {test,expect} from "@playwright/test";
import {randomUUID} from "node:crypto";
import {writeFileSync} from "node:fs";

test("Portada a clasificación con teclado en escritorio o navegación táctil en móvil",async({page},info)=>{
  await page.goto("/");
  for(const path of ["/valorant","/valorant/clasificacion"]){
    if(info.project.name==="movil"){
      await page.locator('a[href="'+path+'"]:visible').first().tap();
      await page.waitForURL(url=>url.pathname===path||url.pathname===path+"/torneos");
      continue;
    }
    let found=false;
    for(let index=0;index<90;index++){
      await page.keyboard.press("Tab");
      const href=await page.evaluate(()=>document.activeElement?.getAttribute("href"));
      if(href===path){
        expect(await page.evaluate(()=>document.activeElement?.matches(":focus-visible"))).toBe(true);
        await page.keyboard.press("Enter");
        await page.waitForURL(url=>url.pathname===path||url.pathname===path+"/torneos");
        found=true;
        break;
      }
    }
    expect(found,"El enlace debe ser accesible con Tab: "+path).toBe(true);
  }
});
test("Capitanía revoca una invitación y la sesión caducada vuelve al acceso",async({page,context})=>{
 await page.goto("/entrar?next=/equipo");await page.getByLabel("Correo").fill("vega@fase1.test");await page.getByLabel("Contraseña").fill("Vega1234!");await page.getByRole("button",{name:"Entrar",exact:true}).click();
 const email="invitado-"+randomUUID().slice(0,8)+"@example.test";await page.getByLabel("Correo del jugador").first().fill(email);
 await page.getByRole("button",{name:"Generar código de invitación"}).first().click();
 const row=page.locator(".op-card").filter({has:page.getByText(email,{exact:true})}).filter({has:page.getByRole("button",{name:"Revocar invitación"})}).last();
 const token=await row.locator("code").innerText();await row.getByRole("button",{name:"Revocar invitación"}).click();await expect(page.locator("code").filter({hasText:token})).toHaveCount(0);
 await context.clearCookies();await page.goto("/equipo");await expect(page.getByLabel("Contraseña")).toBeVisible();
 await page.goto("/alta?invite="+token);await page.getByLabel("Correo").fill(email);await page.getByLabel("Nick",{exact:true}).fill("retirado"+randomUUID().slice(0,6));
 await page.getByLabel("Contraseña").fill("SoloInvitado123!");await page.getByRole("button",{name:"Activar cuenta y unirme"}).click();
 await expect(page.getByText(/La invitación ha caducado, ya se usó/)).toBeVisible();
});
test("Preferencia de movimiento, privacidad del perfil y coste de encontrar una competición",async({page},info)=>{
 await page.emulateMedia({reducedMotion:"reduce"});await page.goto("/");
 const steps=[];const hero=page.getByRole("link",{name:/Ficha del torneo/i}).first();
 if(await hero.isVisible()){await hero.click();await page.waitForURL(/\/torneos\//);steps.push("Ficha del torneo");}
 else {await page.locator('li[data-game="valorant"] a').click();await page.waitForURL(/\/valorant/);steps.push("Circuito");const link=page.locator('main a[href*="/torneos/"]:visible').first();await link.click();await page.waitForURL(/\/torneos\//);steps.push("Ficha del torneo");}
 const tour=page.url();await page.goto("/jugadores/aitz");await expect(page.locator("main")).not.toContainText(/@fase1\.test|Dato privado de ejemplo/);
 await page.goto("/cookies");const cookies=(await page.context().cookies()).map(c=>c.name);
 await page.goto("/robots.txt");const robots=await page.locator("body").innerText();
 writeFileSync("docs/qa/correcciones/pruebas/primera-visita-"+info.project.name+".json",JSON.stringify({steps,tour,cookies,robots},null,2));
});
