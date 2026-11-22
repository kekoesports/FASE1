import { expect, test, type Page } from "@playwright/test";
import { randomUUID } from "node:crypto";

async function entrarEnEquipo(page:Page,email:string,password:string){
  await page.goto("/entrar?next=/equipo");
  await page.getByLabel("Correo").fill(email);
  await page.getByLabel("Contraseña").fill(password);
  await page.getByRole("button",{name:"Entrar",exact:true}).click();
  await page.waitForURL(url=>url.pathname==="/equipo");
}

test("Un jugador invitado que ya pertenece al rival conserva su club del mismo juego",async({page,context})=>{
  await entrarEnEquipo(page,"vega@fase1.test","Vega1234!");
  const email="rivalqa@example.test";
  const cards=page.locator(".op-card").filter({has:page.getByText(email,{exact:true})});
  const previous=new Set(await cards.locator("code").allTextContents());
  await page.getByLabel("Correo del jugador").first().fill(email);
  await page.getByRole("button",{name:"Generar código de invitación"}).first().click();
  await expect.poll(async()=>(await cards.locator("code").allTextContents()).some(code=>!previous.has(code))).toBe(true);
  const token=(await cards.locator("code").allTextContents()).find(code=>!previous.has(code))!;
  await context.clearCookies();
  await entrarEnEquipo(page,email,"EnsayoLocalFASE1!");
  await page.goto("/alta?invite="+token);
  await page.getByRole("button",{name:"Unirme al equipo"}).click();
  await expect(page.getByText("Ya perteneces a un club de este juego.",{exact:true})).toBeVisible();
});

test("El responsable con un correo existente recibe ayuda y puede cerrar su sesión", async ({ page }) => {
  await page.goto("/alta");
  const id = randomUUID().slice(0,8);
  await page.getByLabel("Fecha de fundación").fill("2020-03-14");
  await page.getByLabel("Nombre del club").fill("Cantera " + id);
  await page.getByLabel("Siglas").fill("CQA");
  await page.getByLabel("Juego principal").selectOption({label:"VALORANT"});
  await page.getByLabel("Presentación del equipo").fill("Solicitud de ensayo para la competición de clubes.");
  await page.getByLabel("Nick",{exact:true}).fill("ensayo" + id);
  await page.getByLabel("Correo").fill("marcoqa@example.test");
  await page.getByLabel("Contraseña").fill("EnsayoLocalFASE1!");
  await page.getByRole("button",{name:"Registrar club"}).click();
  await expect(page.getByText(/Ese correo ya tiene cuenta/)).toBeVisible();
  await page.goto("/entrar?next=/cuenta");
  await page.getByLabel("Correo").fill("marcoqa@example.test");
  await page.getByLabel("Contraseña").fill("EnsayoLocalFASE1!");
  await page.getByRole("button",{name:"Entrar",exact:true}).click();
  await page.getByRole("button",{name:"Salir",exact:true}).click();
  await page.waitForURL(url=>url.pathname==="/",{timeout:15000});
  await page.goto("/cuenta");
  await expect(page.getByLabel("Contraseña")).toBeVisible();
});

test("El visitante llega desde la portada a una edición que acepta inscripciones",async({page})=>{
  await page.emulateMedia({reducedMotion:"reduce"});
  await page.goto("/");
  await page.locator('header a[href="/valorant"]').first().click();
  await page.waitForURL(url=>url.pathname.startsWith("/valorant"));
  const card=page.locator('main a[href*="/torneos/"]').filter({hasText:/inscripción abierta/i}).first();
  await card.click();
  await expect(page.getByRole("link",{name:/Inscribir mi equipo/}).first()).toBeVisible();
});
