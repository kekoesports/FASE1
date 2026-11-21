import { expect, test } from "@playwright/test";

test("la portada carga los logos y permite recorrer la guía con el teclado", async ({
  page,
}) => {
  await page.goto("/");
  for (const game of ["valorant", "counter-strike-2", "league-of-legends"]) {
    const card = page.locator(`li[data-game="${game}"]`);
    await expect(card.getByRole("link")).toHaveAttribute("href", "/" + game);
    await expect
      .poll(() =>
        card
          .locator("img")
          .evaluate((img) => (img as HTMLImageElement).naturalWidth),
      )
      .toBeGreaterThan(0);
  }
  const guide = page.locator("#guia");
  const poses = new Set<string | null>();
  for (const [name, title, href] of [
    ["Cuenta", "Crea tu perfil de jugador", "/alta"],
    ["Equipo", "Reúne a tus cinco titulares", "/equipo"],
    ["Inscripción", "Reserva plaza en el torneo", "#circuitos"],
    ["Check-in", "Confirma que tu equipo juega", "/equipo"],
  ]) {
    const button = guide.getByRole("button", { name: new RegExp(name) });
    await button.focus();
    await page.keyboard.press("Enter");
    poses.add(await guide.locator("img").getAttribute("src"));
    await expect
      .poll(() =>
        guide
          .locator("img")
          .evaluate((el) => (el as HTMLImageElement).naturalWidth),
      )
      .toBeGreaterThan(0);
    await expect(button).toHaveAttribute("aria-pressed", "true");
    await expect(guide.getByRole("heading", { name: title })).toBeVisible();
    await expect(guide.getByRole("link")).toHaveAttribute("href", href);
  }
  expect(poses.size).toBe(4);
  await guide.hover({ position: { x: 20, y: 40 } });
  await expect
    .poll(() =>
      guide.evaluate((el) =>
        (el as HTMLElement).style.getPropertyValue("--look-x"),
      ),
    )
    .not.toBe("");
  await page.emulateMedia({ reducedMotion: "reduce" });
  const card = page.locator(".circuit a").first();
  await card.hover();
  await expect(card).toHaveCSS("transform", "none");
  await expect(guide.locator(".guide-art img")).toHaveCSS("transform", "none");
});
