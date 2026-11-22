import { chromium, expect } from "@playwright/test";
import { mkdir, writeFile } from "node:fs/promises";
const out = ".data/qa-arena",
  baseURL = "http://127.0.0.1:3001";
await mkdir(out, { recursive: true });
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH || undefined,
});
const failures = [];
async function page(role) {
  const p = await browser.newPage({
    baseURL,
    viewport: { width: 1366, height: 850 },
  });
  p.on("pageerror", (e) => failures.push(e.message));
  if (role) {
    await p.goto("/entrar?perfil=" + role + "&next=/cuenta");
    await p.getByRole("button", { name: "Entrar", exact: true }).click();
    await p.waitForURL((u) => u.pathname === "/cuenta");
  }
  return p;
}
try {
  const captain = await page("capitan"),
    away = await page("rivalMelillaCs"),
    org = await page("guardiaQA"),
    guest = await page();
  await captain.goto("/counter-strike-2/torneos/arena-de-vetos?vista=cuadro");
  await captain
    .getByRole("link", { name: /Abrir sala/ })
    .first()
    .click();
  await captain.waitForURL((u) => u.pathname.includes("/cuenta/partidos/"));
  const path = new URL(captain.url()).pathname;
  await away.goto(path);
  await expect(captain.locator(".veto-intro")).toContainText("KORVAX");
  await expect(captain.locator(".map-grid img")).toHaveCount(7);
  await expect(captain.locator(".steam-check")).toContainText("Falta vincular Steam");
  await expect(captain.locator(".steam-check a")).toHaveAttribute("href","/cuenta/conexiones");
  const fresh = await captain.locator(".map-grid button:enabled").count();
  if (fresh === 7)
    await expect(away.locator(".map-grid button:enabled")).toHaveCount(0);
  await captain
    .locator(".veto-board")
    .screenshot({ path: out + "/veto-korvax.png" });
  await captain.setViewportSize({ width: 390, height: 844 });
  await captain
    .locator(".veto-board")
    .screenshot({ path: out + "/veto-movil.png" });
  await guest.goto("/valorant/clasificacion");
  await expect(guest.locator(".standing-head")).toContainText("Liga Horizonte");
  await expect(
    guest.locator(".rank-movement[data-rise=true]").first(),
  ).toContainText("+1");
  await guest
    .locator(".standing-view")
    .screenshot({ path: out + "/clasificacion.png" });
  await guest.getByRole("link", { name: /Etapa 2 ·/ }).click();
  await expect(
    guest.getByText(/Variación frente a la etapa anterior/),
  ).toBeVisible();
  await org.goto("/admin/servidores");
  const host = org.locator("article").filter({ hasText: "Simulación" }).first();
  await host.getByRole("link", { name: /Abrir sala/ }).click();
  await org.waitForURL((u) => u.pathname.includes("/cuenta/partidos/"));
  const completed = new URL(org.url()).pathname;
  await expect(org.locator(".server-status")).toContainText("192.0.2.10");
  await org
    .locator(".server-status")
    .screenshot({ path: out + "/servidor.png" });
  let checks = 0;
  for (const width of [320, 390, 768, 1280, 1920]) {
    await guest.setViewportSize({ width, height: 850 });
    for (const path of [
      "/",
      "/valorant",
      "/valorant/general",
      "/valorant/clasificacion",
      "/valorant/torneos/umbral-jornada",
      "/creadores",
      "/partners",
      "/noticias?seccion=convocatorias",
      "/clubes/korvax",
    ]) {
      const r = await guest.goto(path);
      expect(r.status(), path).toBe(200);
      expect(
        await guest.evaluate(() => document.documentElement.scrollWidth),
        path + " @" + width,
      ).toBeLessThanOrEqual(width + 1);
      checks++;
    }
  }
  expect(failures).toEqual([]);
  await writeFile(
    out + "/resultado.json",
    JSON.stringify({ checks, path, completed, fresh }, null, 2),
  );
  console.log(JSON.stringify({ checks, path, completed, fresh }));
} finally {
  await browser.close();
}
