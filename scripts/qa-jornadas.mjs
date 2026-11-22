import { chromium, expect } from "@playwright/test";
import { mkdir, writeFile } from "node:fs/promises";
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH || undefined,
});
const baseURL = "http://127.0.0.1:3001",
  out = ".data/qa-jornadas",
  errors = [],
  checks = [];
await mkdir(out, { recursive: true });
const ctx = () =>
    browser.newContext({ baseURL, viewport: { width: 1440, height: 900 } }),
  guest = await (await ctx()).newPage();
const watch = (p) => p.on("pageerror", (e) => errors.push(e.message));
watch(guest);
async function open(p, path) {
  let r = await p.goto(path);
  expect(r.status(), path).toBe(200);
  await expect(p.locator("body")).not.toContainText("Application error");
  checks.push(path);
}
async function login(profile) {
  const p = await (await ctx()).newPage();
  watch(p);
  await open(p, "/entrar?perfil=" + profile + "&next=/cuenta");
  await p.getByRole("button", { name: "Entrar", exact: true }).click();
  await p.waitForURL((u) => u.pathname === "/cuenta");
  return p;
}
try {
  const gsl = "/counter-strike-2/torneos/gsl-semanal",
    liga = "/league-of-legends/torneos/liga-de-grupos";
  for (const [width, height] of [
    [320, 568],
    [667, 375],
    [375, 667],
    [390, 844],
    [768, 1024],
    [1366, 768],
    [1440, 900],
    [1920, 1080],
  ]) {
    await guest.setViewportSize({ width, height });
    await open(guest, "/");
    await expect(guest.locator(".circuit-grid li")).toHaveCount(3);
    const bottom = await guest
      .locator(".home-wrap .sponsor-ticker")
      .first()
      .evaluate((e) => e.getBoundingClientRect().bottom);
    expect(bottom,"La franja es visible tras el catálogo").toBeGreaterThan(0);
    if(width>=1024)expect(await guest.locator(".home-wrap").evaluate(e=>e.getBoundingClientRect().width)).toBeLessThanOrEqual(1280);
    await guest
      .locator(".arena-copy")
      .first()
      .evaluate(async (e) => {
        await Promise.all(
          e
            .getAnimations({ subtree: true })
            .filter((a) => a.effect?.getTiming().iterations !== Infinity)
            .map((a) => a.finished.catch(() => {})),
        );
      });
    await guest.screenshot({ path: out + "/home-" + width + ".png" });
    for (const path of [
      "/league-of-legends/torneos",
      gsl + "?vista=cuadro",
      liga + "?vista=cuadro",
      "/league-of-legends/estadisticas",
      "/noticias",
      "/clubes/korvax",
      "/media-kit",
      "/sobre-nosotros",
    ]) {
      await open(guest, path);
      const overflow = await guest.evaluate(
        () => document.documentElement.scrollWidth > innerWidth + 1,
      );
      expect(overflow, path + " " + width).toBe(false);
      if (path.includes("gsl-") && [390, 1440].includes(width))
        await guest
          .locator(".weekly-board")
          .screenshot({ path: out + "/cuadro-" + width + ".png" });
    }
  }
  await open(guest, "/league-of-legends/torneos");
  const card = guest
    .locator(".match-card")
    .filter({ hasText: "Liga de las Cuatro Casas" });
  await card.locator("a").hover();
  await expect(card.locator(".flip-back")).toHaveCSS("transform","matrix(1, 0, 0, 1, 0, 0)");
  await expect(card.locator(".flip-back")).toContainText("28 convocados");
  await expect(card.locator(".flip-back")).toContainText("KORVAX");
  const editions = [];
  for (const game of ["counter-strike-2", "league-of-legends", "valorant"]) {
    for (const tab of [
      "",
      "/general",
      "/normativa",
      "/clasificacion",
      "/calendario",
      "/estadisticas",
      "/actualizaciones",
      "/torneos",
    ]) {
      await open(guest, "/" + game + tab);
      if (tab === "/actualizaciones")
        await expect(
          guest.getByRole("heading", { name: /Versión/ }),
        ).toBeVisible();
      if (tab === "/torneos")
        editions.push(
          ...(await guest
            .locator(".match-card>a")
            .evaluateAll((es) => es.map((e) => e.pathname))),
        );
    }
  }
  for (const url of editions)
    for (const view of [
      "informacion",
      "participantes",
      "estadisticas",
      "cuadro",
    ]) {
      await open(guest, url + "?vista=" + view);
    }
  await open(guest, gsl);
  await guest.getByRole("link", { name: /LIVE DE EJEMPLO/ }).click();
  await expect(guest.locator("video")).toBeVisible();
  await open(guest, "/media-kit");
  const zip = await guest.request.get("/media-kit/fase1-emision.zip");
  expect((await zip.body()).subarray(0, 2).toString()).toBe("PK");
  await guest.getByRole("button", { name: "Pedir ayuda" }).click();
  await guest.getByLabel("Tu pregunta").fill("quiero banear un mapa");
  await guest.getByRole("button", { name: "Consultar", exact: true }).click();
  await expect(guest.locator(".desk-answer")).toContainText("capitanía local");
  await guest.getByLabel("Tu pregunta").fill("no puedo hacer check-in");
  await guest.getByRole("button", { name: "Consultar", exact: true }).click();
  await expect(guest.locator(".desk-answer")).not.toContainText(
    "capitanía local",
  );
  const home = await login("capitan"),
    away = await login("rivalMelillaCs");
  await open(home, gsl + "?vista=cuadro");
  await home
    .getByRole("link", { name: /Abrir sala/ })
    .first()
    .click();
  await home.waitForURL((u) => /^\/cuenta\/partidos\/\d+$/.test(u.pathname));
  const room = new URL(home.url()).pathname;
  await open(away, room);
  for (const p of [home, away]) {
    await p.reload();
    const lineup = p.locator('form:has(input[value="lineup"])');
    if(await lineup.count()){
    await expect(lineup.locator("input[type=checkbox]")).toHaveCount(7);
    await lineup.getByRole("button").click();
    await expect(
      p.getByText("Decisión guardada.", { exact: true }),
    ).toBeVisible();
    }
    const days = p.locator('form:has(input[value="days"])');
    if (await days.count()) {
      await days.locator("input[type=checkbox]").last().check();
      await days.getByRole("button").click();
      await expect(
        p.getByText("Decisión guardada.", { exact: true }),
      ).toBeVisible();
    }
  }
  for (let i = 0; i < 6; i++) {
    for (const p of [home, away]) {
      await p.reload();
      const form = p.locator('form:has(input[value="veto"])');
      if (await form.locator("button:enabled").count()) {
        await form.locator("button:enabled").first().click();
        await expect(
          p.getByText("Decisión guardada.", { exact: true }),
        ).toBeVisible();
      }
    }
  }
  await home.reload();
  await expect(home.getByText(/Decisivo ·/)).toBeVisible();
  await expect(home.getByText(/Hora acordada/)).toBeVisible();
  await home.locator(".prep").screenshot({ path: out + "/sala-capitan.png" });
  const staff = await login("organizacion");
  await open(staff, "/admin/emisiones");
  await expect(staff.getByText(/Pulso Live/).first()).toBeVisible();
  await open(guest, "/clubes/korvax");
  await guest.getByLabel("Tu alias").fill("Prueba de cantera");
  await guest.getByLabel("Correo de respuesta").fill("qa-jornada@example.test");
  await guest
    .getByLabel("Juego, rol y trayectoria")
    .fill("Prueba local de la bandeja del club.");
  await guest.getByRole("button", { name: "Enviar al club" }).click();
  await expect(guest.getByText(/Solicitud registrada/)).toBeVisible();
  await open(home, "/equipo");
  await home.getByText(/Presentación pública y solicitudes/).click();
  await expect(home.getByText("qa-jornada@example.test")).toBeVisible();
  expect(errors).toEqual([]);
  console.log(
    "OK:",
    checks.length,
    "visitas,",
    editions.length,
    "ediciones,",
    room,
  );
  await writeFile(
    out + "/resumen.json",
    JSON.stringify(
      { checks: checks.length, editions: editions.length, room, errors },
      null,
      2,
    ),
  );
} finally {
  await browser.close();
}
