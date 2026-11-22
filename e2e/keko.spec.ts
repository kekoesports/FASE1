import { expect, test } from "@playwright/test";
test("un visitante puede actualizar su valoración y organización ve una única respuesta", async ({
  page,
  browser,
}) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Pedir ayuda" }).click();
  await page.getByLabel("Tu pregunta").fill("Qué significa BO3");
  await page.getByRole("button", { name: "Consultar", exact: true }).click();
  await page.getByRole("button", { name: "Sí, resuelta" }).click();
  await expect(
    page.getByText("Valoración guardada.", { exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Necesito más ayuda" }).click();
  await expect(
    page.getByRole("button", { name: "Necesito más ayuda" }),
  ).toHaveAttribute("aria-pressed", "true");
  const admin = await browser.newPage({
    baseURL: process.env.E2E_BASE_URL ?? "http://localhost:3000",
  });
  await admin.goto("/entrar?next=/admin/soporte");
  await admin.getByLabel("Correo").fill(process.env.ADMIN_EMAIL!);
  await admin.getByLabel("Contraseña").fill(process.env.ADMIN_PASSWORD!);
  await admin.getByRole("button", { name: "Entrar", exact: true }).click();
  await expect(
    admin.getByRole("heading", { name: "¿Cuánto resuelve KEKO?" }),
  ).toBeVisible();
  await expect(admin.getByText("0 de 1", { exact: true })).toBeVisible();
  await admin.context().close();
});

test("KEKO espera un minuto de inactividad, respeta el formulario y recuerda el cierre",async({page})=>{
  await page.clock.install();
  await page.goto("/contacto");
  const panel=page.getByRole("region",{name:"Agente KEKO",exact:true});
  const brand=page.getByLabel("Nombre o alias",{exact:true});
  await brand.focus();await page.clock.fastForward(61000);
  await expect(panel).toHaveCount(0);
  await brand.blur();await page.mouse.move(80,100);await page.clock.fastForward(59000);
  await expect(panel).toHaveCount(0);
  await page.clock.fastForward(1500);
  await expect(panel.getByText(/¿Te ayudo/)).toBeVisible();
  await panel.getByRole("button",{name:"Cerrar soporte"}).click();
  await page.goto("/kekocoins");await page.clock.fastForward(65000);
  await expect(panel).toHaveCount(0);
});
