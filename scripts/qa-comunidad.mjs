import { chromium, expect } from "@playwright/test";
import { mkdir, writeFile } from "node:fs/promises";
const out = ".data/qa-comunidad",
  baseURL = "http://127.0.0.1:3001",
  tag = Date.now().toString(36),
  checks = [],
  errors = [];
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH || undefined,
});
async function session(role) {
  const ctx = await browser.newContext({
      baseURL,
      viewport: { width: 1440, height: 900 },
    }),
    p = await ctx.newPage();
  p.on("pageerror", (e) => errors.push(e.message));
  p.setDefaultTimeout(8000);
  if (role) {
    await p.goto("/entrar?perfil=" + role + "&next=/cuenta");
    await p.getByRole("button", { name: "Entrar", exact: true }).click();
    await p.waitForURL((u) => u.pathname === "/cuenta");
  }
  return p;
}
async function visit(p, path) {
  const response = await p.goto(path);
  expect(response.status(), path).toBe(200);
  await expect(p.locator("body")).not.toContainText("Application error");
  checks.push(path);
}
await mkdir(out, { recursive: true });
try {
  const guest = await session(),
    admin = await session("guardiaQA"),
    captain = await session("capitan"),
    creator = await session("creadora");
  await visit(guest, "/");
  for (const [width, height] of [
    [1920, 960],
    [1440, 900],
    [1024, 768],
    [768, 900],
    [390, 844],
    [320, 640],
  ]) {
    await guest.setViewportSize({ width, height });
    await guest.evaluate(() => scrollTo(0, 0));
    await expect(guest.locator(".home-wrap")).toBeVisible();
    expect(
      await guest.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth + 1,
      ),
    ).toBeTruthy();
    const hero = await guest.locator(".home-carousel").boundingBox();
    expect(hero.width).toBeLessThanOrEqual(1250);
    await guest.screenshot({ path: out + "/portada-" + width + ".png" });
  }
  await guest.setViewportSize({ width: 1440, height: 900 });
  await visit(guest, "/valorant");
  const card = guest.locator(".event-card-link").first();
  await card.hover();
  await expect(card.locator(".flip-back")).toHaveCSS(
    "transform",
    "matrix(1, 0, 0, 1, 0, 0)",
  );
  const dest = await card.getAttribute("href");
  await card.click({ position: { x: 12, y: 10 } });
  await guest.waitForURL((u) => u.pathname === dest);
  await expect(guest.locator(".edition-trophy").first()).toBeVisible();
  await visit(guest, "/partners");
  await expect(guest.getByRole("heading", { name: "ClipHub" })).toBeVisible();
  await expect(
    guest.getByRole("heading", { name: "Partners tecnológicos" }),
  ).toBeVisible();
  await visit(captain, "/equipo");
  await captain
    .getByText("Publicar vacantes de jugadores y creadores", { exact: true })
    .click();
  const title = "Analista QA " + tag;
  await captain.getByLabel("Puesto que buscas").fill(title);
  await captain
    .locator('form:has(input[name="title"]) select[name="kind"]')
    .selectOption("creador");
  await captain
    .getByLabel("Juego de la convocatoria")
    .selectOption({ label: "Counter-Strike 2" });
  await captain
    .getByLabel("Requisitos y disponibilidad")
    .fill("Narración y análisis de las rondas en directo.");
  await captain.getByRole("button", { name: "Publicar convocatoria" }).click();
  await visit(guest, "/noticias?seccion=convocatorias&juego=counter-strike-2");
  await guest
    .locator("article")
    .filter({ has: guest.getByRole("heading", { name: title }) })
    .getByRole("link")
    .click();
  await guest.getByLabel("Tu alias").fill("Casting QA");
  await guest.getByLabel("Correo de respuesta").fill(tag + "@example.test");
  await guest
    .getByLabel("Juego, rol y trayectoria")
    .fill("Disponible para la liga semanal los sábados.");
  await guest.getByRole("button", { name: "Enviar al club" }).click();
  await expect(guest.getByText(/Solicitud registrada/)).toBeVisible();
  await visit(captain, "/equipo");
  await captain.getByText(/Presentación pública y solicitudes/).click();
  await expect(captain.getByText(tag + "@example.test")).toBeVisible();
  await captain
    .getByText("Publicar vacantes de jugadores y creadores", { exact: true })
    .click();
  await captain
    .locator("form")
    .filter({ hasText: title })
    .getByRole("button", { name: "Cerrar vacante" })
    .click();
  await visit(guest, "/noticias?seccion=convocatorias");
  await expect(guest.getByText(title)).toHaveCount(0);
  await visit(creator, "/creadores");
  const form = creator.locator("#comunidad form").first();
  await form.getByLabel("Nombre del evento").fill("Duelo QA " + tag);
  await form
    .getByLabel("Día del evento")
    .fill(new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10));
  await form.getByLabel("Plazas para fans").fill("2");
  await form.getByRole("button").click();
  await creator.waitForURL((u) => /\/retos\/\d+$/.test(u.pathname));
  const duel = new URL(creator.url()).pathname;
  for (const name of ["Uno", "Dos", "Tres"]) {
    await visit(guest, duel);
    await guest.getByLabel("Alias público").fill(name);
    await guest
      .getByLabel("Correo de contacto")
      .fill(name + "-" + tag + "@example.test");
    await guest.locator("form .cta").click();
    await expect(
      guest.locator(".queue-row").filter({ hasText: name }),
    ).toContainText(name === "Tres" ? "En espera" : "Convocado");
  }
  await expect(guest.locator("body")).not.toContainText(tag + "@example.test");
  await visit(creator, duel);
  await creator.getByRole("button", { name: "Liberar plaza de Uno" }).click();
  await visit(guest, duel);
  await expect(
    guest.locator(".queue-row").filter({ hasText: "Tres" }),
  ).toContainText("Convocado");
  await visit(creator, duel);
  await creator.getByRole("button", { name: "Cerrar reto" }).click();
  await visit(guest, "/creadores");
  const brief = guest.locator("#comunidad form").first();
  await brief.getByLabel("Formato de comunidad").selectOption("asesoria");
  await brief.getByLabel("Nombre del evento").fill("Proyecto QA " + tag);
  await brief
    .getByLabel("Canal de Twitch o YouTube")
    .fill("https://www.twitch.tv/fase1ejemplo");
  await brief.getByLabel("Correo del creador").fill(tag + "@example.test");
  await brief
    .getByLabel("Día del evento")
    .fill(new Date(Date.now() + 9 * 86400000).toISOString().slice(0, 10));
  await brief.getByRole("button").click();
  await visit(admin, "/admin/comunidades");
  const request = admin
    .locator("article")
    .filter({ hasText: "Proyecto QA " + tag });
  await request.getByRole("button", { name: "Tomar solicitud" }).click();
  await expect(request).toContainText("En revisión");
  await request.getByRole("link", { name: "Preparar invitación" }).click();
  await expect(admin.locator("input[type=email]").first()).toHaveValue(
    tag + "@example.test",
  );
  await visit(admin, "/admin/comunidades");
  await request.getByRole("button", { name: "Cerrar solicitud" }).click();
  await visit(admin, "/admin");
  const nav = [
    ...new Set(
      await admin
        .locator("a[href^='/admin']")
        .evaluateAll((es) => es.map((e) => e.pathname)),
    ),
  ];
  for (const href of nav) await visit(admin, href);
  await visit(captain, "/cuenta/kekos");
  await expect(
    captain.getByRole("heading", { name: "Mis recompensas" }),
  ).toBeVisible();
  expect(errors).toEqual([]);
  await writeFile(
    out + "/resultado.json",
    JSON.stringify(
      { visitas: checks.length, admin: nav.length, errors },
      null,
      2,
    ),
  );
  console.log(
    "OK",
    checks.length,
    "visitas y",
    nav.length,
    "destinos de organización",
  );
} finally {
  await browser.close();
}
