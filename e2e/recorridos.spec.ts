/**
 * Recorridos end to end sobre la app arrancada con los datos de demostración.
 * Ejecutar tras `pnpm db:reset`. Modifican datos: vuelve a sembrar antes de repetir.
 */
import { test, expect, type Page } from "@playwright/test";

async function login(page: Page, email: string, pw: string, next = "/cuenta") {
  await page.goto(`/entrar?next=${encodeURIComponent(next)}`);
  await page.getByLabel("Correo").fill(email);
  await page.getByLabel("Contraseña").fill(pw);
  await page.getByRole("button", { name: "Entrar" }).click();
  await page.waitForURL((u) => !u.pathname.startsWith("/entrar"));
}

test("1 · un visitante ve las tres cards, entra en VALORANT y recorre las cuatro pestañas", async ({ page }) => {
  await page.goto("/");
  for (const g of ["League of Legends", "Counter-Strike 2", "VALORANT"]) await expect(page.getByRole("heading", { level: 2, name: g })).toBeVisible();
  await expect(page.getByText("PUBG MOBILE")).toHaveCount(0);
  await page.locator('li[data-game="valorant"]').getByRole("link", { name: /VALORANT/ }).click();
  await expect(page).toHaveURL(/\/valorant$/);
  for (const [tab, h] of [["General", "Circuito de VALORANT"], ["Normativa", "Normativa"], ["Clasificación", "Clasificación de temporada"], ["Calendario", "Calendario"]]) {
    await page.getByRole("navigation", { name: "Secciones de VALORANT" }).getByRole("link", { name: tab }).click();
    await expect(page.getByRole("heading", { level: 1, name: new RegExp(h) })).toBeVisible();
  }
});

test("2 · staff crea una noticia de VALORANT, la previsualiza, la publica y aparece en la Home y en el juego", async ({ page }) => {
  await login(page, "staff@fase1.test", "Staff1234!", "/admin/noticias/nueva");
  await page.getByLabel("Título").fill("Prueba E2E: Rompeolas presenta plantilla");
  await page.getByLabel("Entradilla").fill("Entradilla de prueba.");
  await page.getByLabel(/Cuerpo/).fill("Cuerpo de prueba.");
  await page.getByLabel("Juego").selectOption({ label: "VALORANT" });
  await page.getByRole("button", { name: "Guardar" }).click();
  await expect(page.getByText("Borrador guardado.")).toBeVisible();
  await page.getByRole("link", { name: "Vista previa" }).click();
  await expect(page.getByRole("heading", { name: "Prueba E2E: Rompeolas presenta plantilla" })).toBeVisible();
  await page.getByRole("link", { name: "Volver a editar" }).click();
  await page.getByLabel("Texto alternativo de la portada").fill("Plantilla de Rompeolas");
  await page.getByLabel("Estado").selectOption("published");
  await page.getByLabel("Destacada en la Home").check();
  await page.getByRole("button", { name: "Guardar" }).click();
  await expect(page.getByText("Noticia publicada.")).toBeVisible();
  await page.goto("/");
  await expect(page.getByRole("link", { name: "Prueba E2E: Rompeolas presenta plantilla" })).toBeVisible();
  await page.goto("/valorant/general");
  await expect(page.getByRole("link", { name: "Prueba E2E: Rompeolas presenta plantilla" })).toBeVisible();
});

test("3 · admin añade un patrocinador y aparece en la barra en su orden", async ({ page }) => {
  await login(page, "admin@fase1.test", "Admin1234!", "/admin/patrocinadores");
  await page.getByLabel("Nombre").fill("Patrocinador E2E");
  await page.getByLabel("Enlace").fill("https://example.com/e2e");
  await page.getByLabel("Orden", { exact: true }).last().fill("3");
  await page.getByRole("button", { name: "Añadir" }).click();
  await expect(page.getByText("Patrocinador añadido.")).toBeVisible();
  await page.goto("/");
  const names = (await page.getByRole("region",{name:"Patrocinadores",exact:true}).getByRole("link").allInnerTexts()).map(n=>n.toUpperCase());
  expect(names).toContain("PATROCINADOR E2E");
  expect(names.indexOf("PATROCINADOR E2E")).toBeLessThan(names.indexOf("PATROCINADOR 4"));
});

test("4 · admin oculta Counter-Strike 2: desaparecen card, menú y rutas; al mostrarlo regresan", async ({ page }) => {
  await login(page, "admin@fase1.test", "Admin1234!", "/admin/juegos");
  await page.getByRole("switch", { name: "Mostrar Counter-Strike 2" }).click();
  await expect(page.getByText("Juego oculto en la web.")).toBeVisible();
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 2, name: "Counter-Strike 2" })).toHaveCount(0);
  expect((await page.goto("/counter-strike-2"))?.status()).toBe(404);
  await page.goto("/admin/juegos");
  await page.getByRole("switch", { name: "Mostrar Counter-Strike 2" }).click();
  await expect(page.getByText("Juego visible en la web.")).toBeVisible();
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 2, name: "Counter-Strike 2" })).toBeVisible();
});

test("5 · staff no puede publicar normativa ni gestionar usuarios", async ({ page }) => {
  await login(page, "staff@fase1.test", "Staff1234!", "/admin");
  await expect(page.getByRole("link", { name: "Usuarios y roles" })).toHaveCount(0);
  await page.goto("/admin/usuarios");
  await expect(page).toHaveURL(/\/admin\?error=/);
  await page.goto("/admin/normativa");
  await expect(page.getByText("Puedes preparar borradores. Publicarlos lo hace un admin.")).toBeVisible();
  await expect(page.getByRole("button", { name: "Publicar" })).toHaveCount(0);
});

test("6 · un jugador sin permisos no entra en el panel", async ({ page }) => {
  await login(page, "noa7@fase1.test", "Noa71234!", "/admin");
  await expect(page).toHaveURL(/\/cuenta\?error=/);
});

test("7 · el árbitro resuelve una reclamación y el cuadro avanza al ganador", async ({ page }) => {
  await login(page, "staff@fase1.test", "Staff1234!", "/admin/partidos");
  const card = page.locator("form", { has: page.getByRole("button", { name: "Resolver y firmar" }) }).first();
  await card.locator('input[name="scoreA"]').fill("2");
  await card.locator('input[name="scoreB"]').fill("1");
  await card.getByLabel("Resolución motivada").fill("El suplente figuraba en la plantilla congelada.");
  await card.getByRole("button", { name: "Resolver y firmar" }).click();
  await expect(page.getByText("Reclamación resuelta. El resultado ya es oficial.")).toBeVisible();
  await page.goto("/league-of-legends/torneos/lol-open-2");
  await expect(page.getByText("En revisión")).toHaveCount(0);
});

test("8 · el perfil de noa7 muestra la vitrina con el club de cada trofeo", async ({ page }) => {
  await page.goto("/jugadores/noa7");
  await expect(page.getByRole("heading", { name: "Vitrina." })).toBeVisible();
  await expect(page.getByText("VALORANT · 18 jul 2026 · con Faro Sur")).toBeVisible();
  await expect(page.getByText(/con Atalaya Esports/).first()).toBeVisible();
  await expect(page.getByText("Por conseguir")).toBeVisible();
});

test("9 · el perfil de un menor muestra solo nick y palmarés", async ({ page }) => {
  await page.goto("/jugadores?q=aitz");
  await expect(page.locator("main li").filter({hasText:"aitz"})).not.toContainText("VALORANT");
  await page.goto("/clubes/atalaya-esports");
  await expect(page.getByRole("link",{name:"aitz",exact:true})).toHaveCount(0);
  await page.goto("/jugadores/aitz");
  await expect(page.getByRole("heading", { level: 1, name: "aitz" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Clubes." })).toHaveCount(0);
  await expect(page.getByText(/En la liga desde/)).toHaveCount(0);
});

test("10 · la clasificación pública muestra la versión oficial y el desglose", async ({ page }) => {
  await page.goto("/valorant/clasificacion");
  await expect(page.getByText(/Versión oficial n\.º 2/)).toBeVisible();
  await page.getByText("Tercio Norte").first().click();
  await expect(page.getByText("De dónde salen los 170 puntos").first()).toBeVisible();
});

test("Estado del sistema es exclusivo de ADMIN y se adapta a móviles estrechos", async ({page}) => {
  await page.goto("/admin/sistema");
  await expect(page).toHaveURL(/\/entrar/);
  await login(page,"staff@fase1.test","Staff1234!","/admin");
  await expect(page.getByRole("link",{name:"Estado del sistema"})).toHaveCount(0);
  await page.goto("/admin/sistema");
  await expect(page).toHaveURL(/\/cuenta/);
  await page.context().clearCookies();
  await login(page,"admin@fase1.test","Admin1234!","/admin/sistema");
  await expect(page.getByRole("heading",{name:"Estado del sistema."})).toBeVisible();
  await expect(page.getByText("PostgreSQL",{exact:true})).toBeVisible();
  for (const width of [320,390,768,1440]) {
    await page.setViewportSize({width,height:900});
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  }
});
