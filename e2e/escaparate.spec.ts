import { expect, test } from "@playwright/test";

test("la demo conserva los circuitos, las campañas y los clubes del invitacional", async ({ page }) => {
  test.skip(process.env.FASE1_CREATOR_DEMO !== "1", "Requiere los datos de demo:creadores.");
  await page.goto("/");
  const circuits = page.getByRole("navigation", { name: "Circuitos", exact: true });
  for (const slug of ["valorant", "league-of-legends", "counter-strike-2", "rocket-league"]) {
    const link = circuits.locator(`a[href="/${slug}"]`);
    await expect(link).toHaveAccessibleName(/.+/);
    await expect(link.locator("img")).toBeVisible();
    await expect(link).toHaveText("");
  }
  await expect(page.getByRole("link", { name: "Acceso", exact: true })).toBeVisible();
  await expect(page.getByRole("link", { name: "Recompensas", exact: true })).toHaveCount(0);

  await expect(page.getByRole("main").getByRole("heading", { name: /Clubes (partners|participantes)/i })).toHaveCount(0);
  const partners = page.getByRole("contentinfo").getByRole("navigation", { name: "Clubes partners" });
  for (const name of ["Oxygen Gaming", "Melilla Titans", "KORVAX"]) {
    await expect(partners.getByRole("link", { name, exact: true })).toBeVisible();
  }
  await expect(partners.getByRole("link", { name: /Ver todos los clubes/ })).toHaveAttribute("href", "/clubes");

  const ads = page.getByRole("region", { name: "Publicidad de partners" });
  for (const brand of ["SOCIALPRO", "Ciudad Autónoma de Melilla", "NIMA"]) {
    await ads.getByRole("button", { name: "Mostrar " + brand, exact: true }).click();
  }
  const highlights = page.getByRole("region", { name: "Destacados de portada" });
  await highlights.getByRole("button", { name: "Mostrar DimoniX en el circuito" }).click();
  await expect(highlights.getByRole("link", { name: "Ver el club" })).toHaveAttribute("href", "/clubes/dimonix");
  await expect(page.locator(".news-copy h3")).toHaveCount(6);

  await page.goto("/valorant/calendario?torneo=invitacional-de-clubes");
  const fixtures = page.locator(".calendar-fixture");
  await expect(fixtures).toHaveCount(3);
  const monthHeading = page.locator(".month-tools h2");
  const initialMonth = await monthHeading.innerText();
  await page.getByRole("link", { name: "Mes siguiente" }).click();
  await expect(monthHeading).not.toHaveText(initialMonth, { useInnerText: true });
  await page.getByRole("link", { name: "Mes anterior" }).click();
  await expect(monthHeading).toHaveText(initialMonth, { useInnerText: true });
  await expect(fixtures).toHaveCount(3);
  await fixtures.first().click();
  await expect(page).toHaveURL(/\/partidos\/\d+/);

  await page.goto("/entrar?perfil=capitanValorant&next=/");
  await page.getByRole("button", { name: "Entrar", exact: true }).click();
  await page.waitForURL(url => url.pathname === "/");
  await page.getByRole("link", { name: "Recompensas", exact: true }).click();
  await expect(page.getByRole("main")).toContainText(/kekos/i);
});
