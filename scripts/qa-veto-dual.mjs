import { chromium, expect } from "@playwright/test";
import { mkdir } from "node:fs/promises";
const browser = await chromium.launch({
    executablePath: process.env.CHROME_PATH,
  }),
  baseURL = "http://127.0.0.1:3324",
  out = ".data/qa-arena";
async function login(email) {
  const p = await browser.newPage({
    baseURL,
    viewport: { width: 1440, height: 900 },
  });
  await p.goto("/entrar?next=/cuenta");
  await p.getByLabel("Correo").fill(email);
  await p.getByLabel("Contraseña").fill("CopaLocal2026!");
  await p.getByRole("button", { name: "Entrar", exact: true }).click();
  await p.waitForURL((u) => u.pathname === "/cuenta");
  return p;
}
try {
  const a = await login("korvax@copa.test"),
    b = await login("melilla.cs@copa.test");
  await a.goto("/counter-strike-2/torneos/arena-de-vetos?vista=cuadro");
  await a
    .getByRole("link", { name: /Abrir sala/ })
    .first()
    .click();
  await a.waitForURL((u) => u.pathname.includes("/cuenta/partidos/"));
  const room = new URL(a.url()).pathname;
  await b.goto(room);
  await mkdir(out, { recursive: true });
  for (const p of [a, b]) {
    const f = p.locator('form:has(input[value="lineup"])');
    await f.getByRole("button", { name: "Confirmar cinco" }).click();
    await expect(p.getByText("Decisión guardada.")).toBeVisible();
    await (p === a ? b : a).reload();
  }
  const maps = ["Ancient", "Anubis", "Dust II", "Inferno", "Mirage", "Nuke"];
  for (const [i, map] of maps.entries()) {
    const p = i % 2 ? b : a,
      other = i % 2 ? a : b;
    await expect(p.locator(".map-grid button:enabled")).toHaveCount(7 - i);
    await expect(other.locator(".map-grid button:enabled")).toHaveCount(0);
    if (i === 1)
      await p
        .locator(".veto-board")
        .screenshot({ path: out + "/turno-melilla.png" });
    await p
      .locator(".map-grid")
      .getByRole("button", { name: map, exact: true })
      .click();
    await expect(
      p.locator(".map-grid button").filter({ hasText: map }),
    ).toHaveAttribute("data-kind", i === 2 || i === 3 ? "pick" : "ban");
    await expect(
      other.locator(".map-grid button").filter({ hasText: map }),
    ).toHaveAttribute("data-kind", i === 2 || i === 3 ? "pick" : "ban", {
      timeout: 14000,
    });
  }
  await expect(a.locator(".veto-board")).toContainText(
    "Dust II → Inferno → Overpass",
  );
  await a
    .locator(".veto-board")
    .screenshot({ path: out + "/veto-cerrado.png" });
  await b.goto("/cuenta");
  await expect(b.getByText(/Tu turno de veto/).first()).toBeVisible();
  console.log(
    "2 sesiones, 2 alineaciones, 6 turnos y 3 mapas confirmados con actualización automática.",
  );
} finally {
  await browser.close();
}
