import "dotenv/config";
import { expect, test, type Page } from "@playwright/test";
import { randomUUID } from "node:crypto";
async function admin(p: Page, path: string) {
  await p.goto("/entrar?next=" + path);
  await p.getByLabel("Correo").fill(process.env.ADMIN_EMAIL!);
  await p.getByLabel("Contraseña").fill(process.env.ADMIN_PASSWORD!);
  await p.getByRole("button", { name: "Entrar", exact: true }).click();
  await p.waitForURL(url=>url.pathname===path);
}
test("un canal solicita verificación y publica un torneo de su comunidad", async ({
  page,
  browser,
}) => {
  const nick = "canal" + randomUUID().slice(0, 6),
    event = "Copa " + nick;
  await page.goto("/alta");
  await page.getByLabel("Fecha de fundación").fill("2020-03-14");
  await page.getByLabel("Nombre del club").fill("Club "+nick);
  await page.getByLabel("Siglas").fill("CTV");
  await page.getByLabel("Presentación del equipo").fill("Representamos a un club interesado en torneos de comunidad.");
  await page.getByLabel("Nick", { exact: true }).fill(nick);
  await page.getByLabel("Correo").fill(nick + "@example.test");
  await page.getByLabel("Contraseña").fill("PruebaLocal123!");
  await page.getByRole("button", { name: "Registrar club" }).click();
  await expect(page).toHaveURL(/equipo/);
  await page.goto("/recompensas");
  await expect(page).toHaveURL(/cuenta\?error=/);
  await expect(page.getByRole("heading",{name:"Ranking de kekos"})).toHaveCount(0);
  const reviewer=await browser.newPage({baseURL:process.env.E2E_BASE_URL??"http://localhost:3000"});
  await admin(reviewer,"/admin/solicitudes");
  await reviewer.locator("form").filter({has:reviewer.getByRole("heading",{name:"Club "+nick,exact:true})}).getByRole("button",{name:"Aprobar"}).click();
  await expect(reviewer.getByText("Decisión guardada.",{exact:true})).toBeVisible();
  await reviewer.close();
  await page.goto("/recompensas");
  await expect(page.getByRole("heading",{name:"Ranking de kekos"})).toBeVisible();
  await page.goto("/creadores");
  await expect(
    page.getByRole("button", { name: "Publicar mi torneo" }),
  ).toHaveCount(0);
  await page
    .getByLabel("Enlace público del canal")
    .fill("https://example.org/" + nick);
  await page.getByLabel("Seguidores actuales").fill("2400");
  await page
    .getByLabel("¿Qué torneo quieres organizar?")
    .fill("Un torneo comunitario con ocho equipos.");
  await page.getByRole("button", { name: "Enviar canal a revisión" }).click();
  await expect(page.locator("#canal")).toHaveAttribute("data-channel-state", "pending");
  await expect(page.locator("#canal .channel-proof")).toHaveText(/^FASE1-[A-F0-9]+$/i);
  const org = await browser.newPage({
    baseURL: process.env.E2E_BASE_URL ?? "http://localhost:3000",
  });
  await admin(org, "/admin/solicitudes");
  const application = org
    .locator("form")
    .filter({ hasText: nick + "@example.test" });
  await application.getByLabel("He comprobado el código").check();
  await application.getByRole("button", { name: "Aprobar" }).click();
  await expect(
    org.getByText("Decisión guardada.", { exact: true }),
  ).toBeVisible();
  await org.close();
  await page.reload();
  const profileLink=page.locator(".creator-profiles a").filter({hasText:nick});
  await profileLink.click();
  await expect(page.getByRole("heading",{name:nick,exact:true})).toBeVisible();
  await expect(page.getByRole("link",{name:"Abrir canal"})).toHaveAttribute("href","https://example.org/"+nick);
  await page.goto("/creadores");
  await page.getByLabel("Nombre del torneo").fill(event);
  await page.locator("#canal input[name=gold]").fill("Pack de equipación para el equipo");
  await page.getByLabel("Reglamento").fill("Eliminación directa a un mapa.");
  for (const [i, k] of ["close", "checkin", "start"].entries())
    await page
      .locator('#canal [name="' + k + '"]')
      .fill(
        new Date(Date.now() + (10 + i) * 86400000).toISOString().slice(0, 16),
      );
  await page.getByRole("button", { name: "Publicar mi torneo" }).click();
  await page.getByRole("link", { name: event, exact: true }).click();
  await expect(
    page.getByRole("heading", { name: new RegExp(event, "i"), level: 1 }),
  ).toBeVisible();
  await expect(page.getByLabel("Premios de la edición")).toContainText("Pack de equipación para el equipo");
});
test("una campaña de apuestas requiere revisión y solo se sirve en CS2", async ({
  page,
}) => {
  await admin(page, "/admin/patrocinadores");
  const form = page
    .locator("form")
    .filter({ has: page.getByRole("button", { name: "Añadir", exact: true }) });
  const name = "Campaña de prueba " + randomUUID().slice(0, 6);
  async function submit(scope: string, reviewed: boolean) {
    await page.goto("/admin/patrocinadores");
    await form.getByLabel("Nombre").fill(name);
    await form.getByLabel("Enlace").fill("https://example.test/cs");
    await form.getByLabel("Categoría").selectOption("regulated");
    await form.getByLabel("Ubicación").selectOption(scope);
    await form.getByLabel("He revisado").setChecked(reviewed);
    await form.getByRole("button", { name: "Añadir" }).click();
  }
  await submit("valorant", true);
  await expect(page.locator("main").getByRole("alert")).toBeVisible();
  await submit("counter-strike-2", false);
  await expect(page.locator("main").getByRole("alert")).toBeVisible();
  await submit("counter-strike-2", true);
  await expect(
    page.getByText("Patrocinador añadido.", { exact: true }),
  ).toBeVisible();
  for (const path of [
    "/",
    "/valorant",
    "/league-of-legends",
    "/counter-strike-2",
  ]) {
    await page.goto(path);
    await expect(page.getByRole("link", { name, exact: true })).toHaveCount(
      path === "/counter-strike-2" ? 1 : 0,
    );
  }
});


test("la organización publica y oculta una campaña en el carrusel", async ({ page, browser }) => {
  const title = "Convocatoria " + randomUUID().slice(0, 8);
  await admin(page, "/admin/banners");
  const form = page.locator("form").filter({ has: page.getByRole("heading", { name: "Nuevo banner" }) });
  await form.getByLabel("Título").fill(title);
  await form.getByLabel("Botón", { exact: true }).fill("Presentar mi club");
  const preview = form.locator("details.crm-preview");
  await preview.locator("summary").click();
  await expect(preview.getByRole("heading", { name: title })).toBeVisible();
  await preview.getByRole("button", { name: "Móvil" }).click();
  await expect(preview.getByRole("button", { name: "Móvil" })).toHaveAttribute("aria-pressed", "true");
  const visitor = await browser.newPage({ baseURL: process.env.E2E_BASE_URL ?? "http://localhost:3000" });
  await visitor.goto("/");
  await expect(visitor.getByRole("button", { name: "Mostrar " + title })).toHaveCount(0);
  await visitor.close();
  await form.getByRole("button", { name: "Guardar banner" }).click();
  await expect(page.getByText("Banner guardado.", { exact: true })).toBeVisible();
  const campaign = page.locator("form:has(input[name=id])").filter({ has: page.getByRole("heading", { name: title }) });
  await expect(campaign).toBeVisible();
  await page.goto("/");
  const select = page.getByRole("button", { name: "Mostrar " + title });
  await select.click();
  await expect(page.getByRole("heading", { name: title })).toBeVisible();
  await expect(page.locator(".campaign-slide a")).toHaveAttribute("href", "/equipo");
  await page.goto("/admin/banners");
  await campaign.getByLabel("Visible").uncheck();
  await campaign.getByRole("button", { name: "Guardar banner" }).click();
  await expect(page.getByText("Banner guardado.", { exact: true })).toBeVisible();
  await expect(campaign.getByLabel("Visible")).not.toBeChecked();
  await page.goto("/");
  await expect(select).toHaveCount(0);
});

test("los enlaces anteriores de estadísticas llevan a la pestaña de su juego", async ({ page }) => {
  await page.goto("/estadisticas?juego=valorant");
  await expect(page).toHaveURL(/\/valorant\/estadisticas$/);
  await expect(page.getByRole("heading", { level: 1 })).toContainText("VALORANT");
  await expect(page.getByRole("navigation", { name: "Secciones de VALORANT" }).getByRole("link", { name: "Estadísticas" })).toHaveAttribute("aria-current", "page");
});


test("una marca envía su propuesta y organización la recibe en su bandeja", async ({page}) => {
  const brand = "Club Media " + randomUUID().slice(0,8);
  await page.goto("/");
  await page.getByRole("link",{name:"Contacta con nosotros"}).click();
  await page.getByLabel("Marca",{exact:true}).fill(brand);
  await page.getByLabel("Correo de contacto").fill("alianzas@example.test");
  await page.getByLabel("Propuesta",{exact:true}).fill("Nos interesa apoyar la retransmisión de la final.");
  await page.getByRole("button",{name:"Enviar propuesta"}).click();
  await expect(page.getByText("Propuesta recibida por organización.",{exact:true})).toBeVisible();
  await admin(page,"/admin/propuestas");
  const inquiry = page.locator("article").filter({has:page.getByRole("heading",{name:brand})});
  await expect(inquiry.getByRole("link",{name:"alianzas@example.test"})).toBeVisible();
  await expect(inquiry).toContainText("retransmisión de la final");
});

test("contacto, feedback y trabajo llegan a organización con su motivo",async({page})=>{
 const tag=randomUUID().slice(0,8);
 for(const tipo of ["general","feedback","trabajo"]){
   await page.goto("/contacto?tipo="+tipo);
   await page.getByLabel("Nombre o alias").fill("QA "+tipo+" "+tag);
   await page.getByLabel("Correo de contacto").fill(tipo+"-"+tag+"@example.test");
   await page.getByLabel("Mensaje",{exact:true}).fill("Prueba autorizada de recepción desde la web local.");
   await page.getByRole("button",{name:"Enviar mensaje"}).click();
   await expect(page.getByText("Mensaje recibido por organización.")).toBeVisible();
 }
 await admin(page,"/admin/propuestas");
 for(const tipo of ["general","feedback","trabajo"]){
   const row=page.locator("article").filter({has:page.getByRole("heading",{name:"QA "+tipo+" "+tag})});
   await row.getByRole("button",{name:"Marcar como atendido"}).click();
   await expect(row.getByText(/Atendido ·/)).toBeVisible();
 }
});
