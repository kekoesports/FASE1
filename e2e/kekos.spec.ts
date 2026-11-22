import { test, expect, type Page } from "@playwright/test";
async function login(p: Page, email: string, password: string, path: string) {
  await p.goto("/entrar?next=" + path);
  await p.getByLabel("Correo").fill(email);
  await p.getByLabel("Contraseña").fill(password);
  await p.getByRole("button", { name: "Entrar", exact: true }).click();
  await p.waitForURL((u) => u.pathname === path);
}
test("la organización ofrece una recompensa y devuelve las unidades y el saldo al cancelar un canje", async ({
  page,
  browser,
}) => {
  await login(page, "admin@fase1.test", "Admin1234!", "/admin/recompensas");
  const prize = "Póster de temporada QA";
  await page.getByLabel("Recompensa", { exact: true }).fill(prize);
  await page.getByLabel("Coste en Kekos").fill("1");
  await page.getByLabel("Unidades disponibles").fill("1");
  await page.getByRole("button", { name: "Añadir al catálogo" }).click();
  await expect(
    page.getByText(/Póster de temporada QA · 1 disponibles/),
  ).toBeVisible();
  const p = await browser.newPage({
    baseURL: process.env.E2E_BASE_URL || "http://localhost:3000",
  });
  await login(p, "noa7@fase1.test", "Noa71234!", "/cuenta/kekos");
  const form = p.locator("form").filter({ hasText: prize });
  await form.getByRole("button").click();
  await expect(p.getByText(/Pendiente de entrega/)).toBeVisible();
  await page.reload();
  await page.getByRole("button", { name: "Cancelar y devolver saldo" }).click();
  await expect(
    page
      .locator("form")
      .filter({ hasText: prize })
      .filter({ hasText: "Cancelado" }),
  ).toBeVisible();
  await p.reload();
  await expect(form.getByRole("button")).toBeEnabled();
  await expect(p.getByText(/Cancelado · saldo devuelto/)).toBeVisible();
  await p.close();
});
