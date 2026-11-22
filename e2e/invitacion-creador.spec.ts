import "dotenv/config";
import { expect, test } from "@playwright/test";
import { randomUUID } from "node:crypto";

test("la invitación de streamer admite una activación y requiere verificar el canal", async ({
  page,
  browser,
}) => {
  const alias = "inv-" + randomUUID().slice(0, 8),
    email = alias + "@example.test";
  await page.goto("/entrar?next=/admin/creadores-invitados");
  await page.getByLabel("Correo").fill(process.env.ADMIN_EMAIL!);
  await page.getByLabel("Contraseña").fill(process.env.ADMIN_PASSWORD!);
  await page.getByRole("button", { name: "Entrar", exact: true }).click();
  await page.getByLabel("Correo del streamer").fill(email);
  await page
    .getByRole("button", { name: "Crear invitación de 72 horas" })
    .click();
  const link = await page
    .getByRole("link", { name: /Activar invitación de creador/ })
    .getAttribute("href");
  const guest = await browser.newPage({
    baseURL: process.env.E2E_BASE_URL || "http://localhost:3000",
  });
  try {
    await guest.goto(link!);
    await guest.getByLabel("Correo invitado").fill("equivocado@example.test");
    await guest.getByLabel("Alias del canal").fill(alias);
    await guest.getByLabel("Contraseña nueva").fill("CanalInvitadoLocal123!");
    await guest.getByRole("button", { name: "Activar invitación" }).click();
    await expect(
      guest.getByText("Comprueba el correo y el alias"),
    ).toBeVisible();
    await guest.getByLabel("Correo invitado").fill(email);
    await guest.getByLabel("Alias del canal").fill(alias);
    await guest.getByLabel("Contraseña nueva").fill("CanalInvitadoLocal123!");
    await guest.getByRole("button", { name: "Activar invitación" }).click();
    await expect(
      guest.getByRole("button", { name: "Enviar canal a revisión" }),
    ).toBeVisible();
    await expect(
      guest.getByRole("button", { name: /Crear torneo/ }),
    ).toHaveCount(0);
    await guest.goto(link!);
    await expect(
      guest.getByRole("button", { name: "Activar invitación" }),
    ).toHaveCount(0);
  } finally {
    await guest.close();
  }
});
