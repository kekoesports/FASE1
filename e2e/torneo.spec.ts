import "dotenv/config";
import { test, expect, type Page, type Browser } from "@playwright/test";
import { randomBytes } from "node:crypto";

async function openTournament(
  page: Page,
  name: string,
  season: string,
  days: number,
) {
  await page.goto("/admin/torneos");
  await page.getByLabel("Nombre del torneo").fill(name);
  await page
    .locator('select[name="gameId"]')
    .selectOption({ label: "VALORANT" });
  await page.getByLabel("Nombre de la nueva temporada").fill(season);
  for (const [field, extra] of [
    ["close", 0],
    ["checkin", 1],
    ["start", 2],
  ] as const) {
    const date = new Date(Date.now() + (days + extra) * 86400000);
    await page
      .locator("form")
      .filter({
        has: page.getByRole("button", { name: "Crear y abrir inscripción" }),
      })
      .locator('[name="' + field + '"]')
      .fill(date.toISOString().slice(0, 16));
  }
  await page
    .getByLabel("Reglamento de esta edición")
    .fill("Cinco titulares por club. Eliminación simple al mejor de tres.");
  await page.getByRole("button", { name: "Crear y abrir inscripción" }).click();
  const card = page
    .locator("article")
    .filter({ has: page.getByRole("heading", { name, exact: true }) });
  await expect(card).toBeVisible();
  return card;
}
async function signup(browser: Browser, nick: string) {
  const context = await browser.newContext({
    baseURL: process.env.E2E_BASE_URL ?? "http://localhost:3000",
  });
  const page = await context.newPage();
  page.setDefaultTimeout(10000);
  await page.goto("/alta");
  await page.getByLabel("Nick", { exact: true }).fill(nick);
  await page.getByLabel("Correo").fill(nick + "@example.test");
  await page.getByLabel("Contraseña").fill("CuentaDePrueba123!");
  await page.getByLabel("Juego principal").selectOption({ label: "VALORANT" });
  await page.getByRole("button", { name: "Crear mi cuenta" }).click();
  await expect(page).toHaveURL(/\/equipo/);
  return page;
}
test("torneo nuevo desde el alta de equipos hasta los trofeos", async ({
  browser,
  page,
}) => {
  test.setTimeout(180000);
  page.setDefaultTimeout(10000);
  const suffix = randomBytes(3).toString("hex"),
    name = "Open " + suffix,
    season = "Temporada " + suffix;
  await page.goto("/entrar?next=/admin/torneos");
  await page.getByLabel("Correo").fill(process.env.ADMIN_EMAIL!);
  await page.getByLabel("Contraseña").fill(process.env.ADMIN_PASSWORD!);
  await page.getByRole("button", { name: "Entrar", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Organizar torneos" }),
  ).toBeVisible();
  const card = await openTournament(page, name, season, 4);
  const publicPath = (await card
    .getByRole("link", { name: "Ver ficha pública" })
    .getAttribute("href"))!;
  const captains: Page[] = [];
  for (let team = 0; team < 4; team++) {
    const nick = "cap" + team + suffix,
      captain = await signup(browser, nick);
    captains.push(captain);
    await captain
      .getByLabel("Nombre del club")
      .fill("Club " + team + " " + suffix);
    await captain.getByLabel("Siglas").fill("C" + team);
    await captain
      .locator('select[name="game"]')
      .selectOption({ label: "VALORANT" });
    await captain
      .getByRole("button", { name: "Crear club", exact: true })
      .click();
    await captain.getByLabel("Presentación del equipo").fill("Club de cinco titulares que solicita participar.");
    await captain.getByRole("button",{name:"Solicitar admisión"}).click();
    await expect(captain.getByText("En revisión",{exact:true})).toBeVisible();
    await captain.goto(publicPath);
    await captain.getByRole("link",{name:"Inscribir mi equipo"}).click();
    await expect(captain.getByRole("button",{name:"Confirmar inscripción"})).toHaveCount(0);
    await page.goto("/admin/solicitudes");
    const application=page.locator("form").filter({has:page.getByRole("heading",{name:"Club "+team+" "+suffix,exact:true})});
    await application.getByRole("button",{name:"Aprobar"}).click();
    await page.goto("/admin/torneos");
    await captain.goto("/equipo");
    await captain
      .getByRole("button", { name: "Generar código de invitación" })
      .click();
    const code = await captain.locator("code").first().innerText();
    for (let i = 0; i < 4; i++) {
      const member = await signup(browser, "j" + team + i + suffix);
      await member.getByLabel("Código del capitán").fill(code);
      await member.getByRole("button", { name: "Aceptar invitación" }).click();
      await expect(
        member.getByRole("heading", { name: "Club " + team + " " + suffix }),
      ).toBeVisible();
      await member.context().close();
    }
    await captain.goto(publicPath);
    await captain.getByRole("link", { name: "Inscribir mi equipo" }).click();
    await captain
      .getByRole("button", { name: "Confirmar inscripción" })
      .click();
    await expect(
      captain.getByText("Club inscrito.", { exact: true }),
    ).toBeVisible();
  }
  await card.getByRole("button", { name: /Cerrar inscripción/ }).click();
  await expect(
    card.getByRole("button", { name: /publicar cuadro/ }),
  ).toBeVisible();
  for (const c of captains.slice(0, 3)) {
    await c.goto("/equipo");
    await c.getByRole("button", { name: "Confirmar asistencia" }).click();
    await expect(c.getByText("Asistencia confirmada")).toBeVisible();
  }
  await card.getByRole("button", { name: /publicar cuadro/ }).click();
  await expect(
    card.getByRole("link", { name: /Dirigir partidos/ }),
  ).toBeVisible();
  const visitor = await browser.newPage({
    baseURL: process.env.E2E_BASE_URL ?? "http://localhost:3000",
  });
  await visitor.goto(publicPath);
  await expect(
    visitor.getByText("No presentado", { exact: true }),
  ).toBeVisible();
  await page.goto("/admin/partidos");
  const match = page
    .locator("div.border-b")
    .filter({ hasText: name })
    .filter({ has: page.getByRole("button", { name: "Iniciar partido" }) })
    .last();
  await match.getByRole("button", { name: "Iniciar partido" }).click();
  await expect(
    page.getByText("Partido en juego.", { exact: true }),
  ).toBeVisible();
  // Con tres confirmados el primer cabeza de serie pasa directamente a la final.
  await captains[1].goto("/cuenta");
  const proposal = captains[1]
    .locator("form")
    .filter({
      has: captains[1].getByRole("button", { name: "Enviar resultado" }),
    });
  await proposal.locator('[name="scoreA"]').fill("2");
  await proposal.locator('[name="scoreB"]').fill("0");
  await proposal.getByRole("button").click();
  await expect(captains[1].getByText(/Resultado enviado/)).toBeVisible();
  await captains[2].goto("/cuenta");
  await captains[2]
    .getByLabel(/Reclamar: explica/)
    .fill("Solicito revisión del segundo mapa.");
  await captains[2].getByLabel("Evidencia opcional (enlace o referencia)").fill("Acta de mapa de prueba");
  await captains[2].getByRole("button", { name: "Enviar reclamación" }).click();
  await expect(
    captains[2].getByText("Reclamación enviada al árbitro."),
  ).toBeVisible();
  await page.reload();
  const dispute = page
    .locator("form")
    .filter({ has: page.getByRole("button", { name: "Resolver y firmar" }) })
    .filter({ has: page.getByLabel("Club 1 " + suffix, { exact: true }) });
  await dispute.locator('[name="scoreA"]').fill("2");
  await dispute.locator('[name="scoreB"]').fill("1");
  await dispute
    .getByLabel("Resolución motivada")
    .fill("Marcador comprobado por el árbitro.");
  await dispute.getByRole("button").click();
  await expect(
    page.getByText(/Reclamación resuelta. El resultado/),
  ).toBeVisible();
  await match.getByRole("button", { name: "Iniciar partido" }).click();
  await expect(
    page.getByText("Partido en juego.", { exact: true }),
  ).toBeVisible();
  await captains[0].goto("/cuenta");
  const finalForm = captains[0]
    .locator("form")
    .filter({
      has: captains[0].getByRole("button", { name: "Enviar resultado" }),
    });
  await finalForm.locator('[name="scoreA"]').fill("2");
  await finalForm.locator('[name="scoreB"]').fill("0");
  await finalForm.getByRole("button").click();
  await expect(captains[0].getByText(/Resultado enviado/)).toBeVisible();
  await captains[1].goto("/cuenta");
  await captains[1]
    .getByRole("button", { name: "Confirmar resultado" })
    .click();
  await expect(captains[1].getByText(/Resultado confirmado/)).toBeVisible();
  await page.goto("/admin/clasificacion");
  const rank = page
    .locator("div.rounded-\\[var\\(--radius-card\\)\\]")
    .filter({ hasText: season })
    .first();
  await rank
    .getByRole("button", { name: "Cerrar temporada y publicar final" })
    .click();
  await rank
    .getByRole("button", { name: "Conceder trofeo de temporada" })
    .click();
  await expect(page.getByText("Trofeo de temporada concedido.")).toBeVisible();
  await visitor.goto(publicPath);
  await expect(visitor.getByText("Finalizado", { exact: true })).toBeVisible();
  await visitor.goto("/valorant/clasificacion");
  await expect(visitor.getByText("Club 0 " + suffix).first()).toBeVisible();
  await visitor.goto("/jugadores/cap0" + suffix);
  await expect(
    visitor.getByText("Campeón de temporada", { exact: true }).first(),
  ).toBeVisible();
  await openTournament(page, "Segundo " + suffix, "Siguiente " + suffix, 12);
  for (const c of captains) await c.context().close();
  await visitor.close();
});
