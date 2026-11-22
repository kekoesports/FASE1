// Recorrido de aceptación sobre la demo local. Cada ejecución conserva un expediente resuelto.
import { chromium, expect } from "@playwright/test";
import { mkdir, writeFile } from "node:fs/promises";
const baseURL = "http://127.0.0.1:3001",
  out = ".data/qa-soporte";
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH || undefined,
  args: [
    "--disable-background-timer-throttling",
    "--disable-renderer-backgrounding",
  ],
});
const stamp = Date.now(),
  errors = [];
await mkdir(out, { recursive: true });
async function page(profile, width = 1440) {
  const context = await browser.newContext({
    baseURL,
    viewport: { width, height: 900 },
  });
  const p = await context.newPage();
  p.on("pageerror", (e) => errors.push(e.message));
  if (profile) {
    await p.goto("/entrar?perfil=" + profile + "&next=/cuenta");
    await p.getByRole("button", { name: "Entrar", exact: true }).click();
    await p.waitForURL((u) => u.pathname === "/cuenta");
  }
  return p;
}
async function openFinal(p) {
  await p.goto("/valorant/torneos");
  const cup = p.getByRole("link", { name: /Copa Bruma Academia/i }).first();
  await cup.click();
  const board = p.getByRole("link", { name: "Cuadro", exact: true });
  await board.click();
  const final = p
    .locator(".fase-viewer .match[data-match-id]")
    .filter({ hasText: "Oxygen" })
    .filter({ hasText: "Melilla" })
    .last();
  await final.getByRole("link", { name: /chat/i }).click();
  await p.getByRole("button", { name: "Reportar un problema" }).click();
}
async function submit(p, subject) {
  await p.getByRole("button", { name: "Hablar con organización" }).click();
  await p.getByLabel("Asunto", { exact: true }).fill(subject);
  await p.locator("select[name=category]").selectOption("tecnica");
  await p
    .locator("textarea[name=body]")
    .fill(
      "Somos Oxygen. ¿Podéis confirmar dónde consultar el acta y la captura de la final contra Melilla Titans?",
    );
  await p.getByRole("button", { name: "Enviar reporte" }).click();
  await expect(p.locator(".desk-thread h3")).toHaveText(subject);
  return Number(
    (await p.locator(".desk-thread > small").innerText()).match(/#(\d+)/)[1],
  );
}
try {
  const cap = await page("capitanValorant");
  if (process.argv.includes("--presentar")) {
    await openFinal(cap);
    const id = await submit(cap, "Oxygen · Acta de la final de Copa Bruma");
    await cap
      .locator(".desk-window")
      .screenshot({ path: out + "/oxygen-visible.png" });
    await writeFile(out + "/presentacion.json", JSON.stringify({ id }));
    console.log("Presentación real desde Oxygen #" + id);
  } else {
    const admin = await page("guardiaQA"),
      other = await page("rivalMelillaVal"),
      guest = await page(null, 390);
    if (!process.argv.includes("--vistas")) {
      await admin.addInitScript(() => {
        window.audioPeaks = [];
        const original = AudioNode.prototype.connect;
        AudioNode.prototype.connect = function (...args) {
          const result = original.apply(this, args);
          if (args[0] === this.context.destination) {
            const meter = this.context.createAnalyser();
            original.call(this, meter);
            let peak = 0;
            const timer = setInterval(() => {
              const samples = new Float32Array(256);
              meter.getFloatTimeDomainData(samples);
              peak = Math.max(peak, ...samples.map(Math.abs));
            }, 10);
            setTimeout(() => {
              clearInterval(timer);
              window.audioPeaks.push(peak);
              meter.disconnect();
            }, 390);
          }
          return result;
        };
      });
      await admin.goto("/");
      await admin
        .getByRole("button", { name: "Abrir soporte de organización" })
        .click();
      await admin.getByRole("button", { name: "Activar sonido" }).click();
      await expect
        .poll(() => admin.evaluate(() => window.audioPeaks[0] || 0))
        .toBeGreaterThan(0.005);
      await admin
        .context()
        .grantPermissions(["notifications"], { origin: baseURL });
      await admin.getByRole("button", { name: "Avisos del navegador" }).click();
      await expect(
        admin.getByRole("button", { name: "Desactivar notificaciones" }),
      ).toBeVisible();
      await admin.getByRole("button", { name: "Cerrar soporte" }).click();
      await openFinal(cap);
      await cap
        .getByRole("button", { name: "¿Quién hace el check-in?", exact: true })
        .click();
      await expect(cap.locator(".desk-answer")).toContainText("capitanía");
      await cap.getByLabel("Tu pregunta").fill("Hay acoso durante el check-in");
      await cap.getByRole("button", { name: "Consultar", exact: true }).click();
      await expect(cap.locator(".desk-answer")).toContainText("organización");
      const id = await submit(cap, "Consulta de acta · QA " + stamp);
      const alert = admin.locator(".desk-toast");
      await expect(alert).toContainText("#" + id, { timeout: 15000 });
      await expect
        .poll(() => admin.evaluate(() => window.audioPeaks[1] || 0))
        .toBeGreaterThan(0.005);
      await alert.click();
      await admin
        .locator(".desk-thread textarea")
        .fill("Nota privada de guardia");
      await admin.getByRole("button", { name: "Nota interna" }).click();
      await expect(admin.locator(".desk-thread ol")).toContainText(
        "Nota privada",
      );
      await admin
        .locator(".desk-thread textarea")
        .fill(
          "El acta está publicada. Abre Ver acta desde la final del cuadro.",
        );
      await admin.getByRole("button", { name: "Enviar respuesta" }).click();
      await expect(cap.locator(".desk-thread ol")).toContainText(
        "El acta está publicada",
        { timeout: 15000 },
      );
      await expect(cap.locator(".desk-thread ol")).not.toContainText("privada");
      const second = await admin.context().newPage();
      await second.goto("/?ticket=" + id);
      await expect(second.locator(".desk-thread h3")).toContainText(
        "Consulta de acta",
      );
      await expect(second.locator(".desk-thread ol")).toContainText(
        "Nota privada",
      );
      await second.reload();
      await expect(second.locator(".desk-thread ol")).toContainText(
        "El acta está publicada",
      );
      await second.close();
      const hidden = await (
        await other.request.get("/api/soporte?ticket=" + id)
      ).json();
      expect(hidden.selected).toBeNull();
      expect(hidden.posts).toHaveLength(0);
      await admin.getByRole("button", { name: "Silenciar avisos" }).click();
      await admin.getByRole("button", { name: "Resolver ticket" }).click();
      await expect(cap.locator(".desk-thread > small")).toContainText(
        "Resuelto",
        { timeout: 12000 },
      );
      await cap.getByRole("button", { name: "Reabrir expediente" }).click();
      await expect(admin.locator(".desk-notice")).toContainText("#" + id, {
        timeout: 15000,
      });
      expect(await admin.evaluate(() => window.audioPeaks.length)).toBe(2);
      await admin.getByRole("button", { name: "Resolver ticket" }).click();
      await expect(admin.locator(".desk-thread > small")).toContainText(
        "Resuelto",
      );
      await guest.goto("/");
      await guest.getByRole("button", { name: "Pedir ayuda" }).click();
      await guest.getByLabel("Tu pregunta").fill("¿Cómo funciona un BO3?");
      await guest.getByRole("button",{name:"Consultar",exact:true}).click();
      await expect(guest.locator(".desk-answer")).toContainText("dos mapas");
      await expect(
        guest.getByRole("link", {
          name: "Entrar para contactar con organización",
        }),
      ).toBeVisible();
      console.log(
        "Soporte #" +
          id +
          " verificado con Oxygen, rival, organización y visitante. Picos PCM",
        await admin.evaluate(() => window.audioPeaks),
      );
      await admin.context().clearPermissions();
      const denied = await admin.context().newPage();
      await denied.addInitScript(() =>
        Object.defineProperty(Notification, "requestPermission", {
          value: async () => "denied",
        }),
      );
      await denied.goto("/");
      await denied
        .getByRole("button", { name: "Abrir soporte de organización" })
        .click();
      await denied
        .getByRole("button", { name: "Avisos del navegador" })
        .click();
      await expect(denied.locator(".desk-window [role=alert]")).toContainText(
        "Permiso de notificaciones desactivado",
      );
      await denied.close();
    }
    const path = "/valorant/torneos/masters-medianoche";
    for (const width of [1440, 390]) {
      await admin.setViewportSize({ width, height: 900 });
      await admin.goto(path + "?vista=cuadro#edicion");
      await expect(
        admin.locator(".fase-viewer .match[data-match-id]"),
      ).toHaveCount(15);
      await expect(admin.locator(".edition-desk")).toContainText(
        "Vigilia Norte",
      );
      await expect(admin.locator(".edition-partners a")).toHaveCount(2);
      await admin
        .locator(".hub-bracket")
        .screenshot({ path: out + "/cuadro-" + width + ".png" });
      for (const url of [
        "/",
        "/valorant",
        "/league-of-legends",
        "/counter-strike-2",
        "/clubes",
        "/clubes/medianoche-vgn",
        "/creadores",
        "/alta",
        "/noticias",
        "/valorant/calendario",
        "/valorant/estadisticas",
        "/equipo",
        "/admin",
        "/admin/soporte",
        "/admin/creadores-invitados",
        path,
      ]) {
        const res = await admin.goto(url);
        expect(res.status(), url).toBe(200);
        const size = await admin.evaluate(
          () => document.documentElement.scrollWidth,
        );
        if (
          [
            "/",
            "/creadores",
            "/alta",
            "/clubes",
            "/valorant",
            "/valorant/estadisticas",
            "/admin/soporte",
          ].includes(url)
        )
          await admin.screenshot({
            path:
              out +
              "/pagina-" +
              (url.split("/").filter(Boolean).join("-") || "home") +
              "-" +
              width +
              ".png",
          });
        expect(size, url + " @" + width).toBeLessThanOrEqual(width + 1);
      }
      await admin.screenshot({ path: out + "/landing-" + width + ".png" });
    }
    await admin.goto(path + "?vista=estadisticas");
    await expect(admin.locator("main")).toContainText("VGN_");
    await admin
      .getByRole("link", { name: /Ver clasificación de esta temporada/ })
      .click();
    await expect(admin.locator("main")).toContainText("Vigilia Norte");
    await expect(admin.locator("main")).toContainText("Clasificación final");
    await admin.goto("/clubes/medianoche-vgn");
    await expect(admin.locator("main")).toContainText("Masters de Medianoche");
    for (const role of ["vigilia", "senda"]) {
      const finalist = await page(role);
      await finalist.goto(path + "?vista=cuadro");
      const final = finalist
        .locator(".fase-viewer .match[data-match-id]")
        .filter({ hasText: "Vigilia Norte" })
        .filter({ hasText: "Senda Polar" });
      await final.getByRole("link", { name: /Consultar chat/ }).click();
      await expect(
        finalist.getByText(/Vigilia Norte tiene a sus cinco/),
      ).toBeVisible();
      await expect(finalist.getByText(/Senda Polar lista/)).toBeVisible();
      const href = await finalist
        .getByRole("link", { name: /Marcador de ejemplo · Gran final/ })
        .getAttribute("href");
      const shot = await finalist.request.get(href);
      expect(shot.status()).toBe(200);
      expect(shot.headers()["content-type"]).toBe("image/webp");
      await expect(
        finalist.getByRole("button", { name: "Reportar un problema" }),
      ).toBeVisible();
      await finalist.context().close();
    }
    expect(errors).toEqual([]);
    console.log(
      "Dos tamaños, 15 cruces, patrocinadores, campeón y navegación verificados.",
    );
  }
} finally {
  await browser.close();
}
