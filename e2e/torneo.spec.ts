import "dotenv/config";
import { test, expect, type Page, type Browser } from "@playwright/test";
import { randomBytes } from "node:crypto";
import { createDb } from "../src/db";
import { createOpen } from "../src/lib/pilot";
import postgres from "postgres";

async function seedTestIdentities(nicks:string[]) {
  const url=new URL(process.env.DATABASE_URL!);
  if(!url.pathname.endsWith("_e2e"))throw Error("Las identidades de ensayo requieren la base E2E.");
  const db=postgres(url.href,{max:1});
  try {
    await db`insert into game_links(player_id,provider,subject,label)
      select p.id,v.provider,'e2e:'||v.provider||':'||p.id,p.nick
      from players p cross join (values('riot'),('twitter')) v(provider)
      where p.nick in ${db(nicks)}`;
  } finally {await db.end();}
}

async function openTournament(
  page: Page,
  name: string,
  season: string,
  days: number,
  slots: 16 | 40,
) {
  await page.bringToFront();
  await page.goto("/admin/torneos");
  await page.locator("#nuevo-torneo select[name=slots]").selectOption(String(slots));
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
    .fill("Cuatro jornadas de liga y eliminatorias al mejor de tres.");
  await page.getByRole("button", { name: "Crear y abrir inscripción" }).click();
  const card = page
    .locator("article")
    .filter({ has: page.getByRole("heading", { name, exact: true }) });
  await expect(card).toBeVisible({timeout:20000});
  await expect(card.getByRole("link", {name: /Sorteo Champions/})).toBeVisible();
  await expect(card.locator('[name="slots"]')).toHaveValue(String(slots));

}
async function signup(browser: Browser, nick: string, entry:{name:string;tag:string}|{token:string}) {
  const context = await browser.newContext({
    viewport: test.info().project.use.viewport,
    isMobile: test.info().project.use.isMobile,
    hasTouch: test.info().project.use.hasTouch,
    ignoreHTTPSErrors: test.info().project.use.ignoreHTTPSErrors,
    baseURL: test.info().project.use.baseURL ?? process.env.E2E_BASE_URL ?? "http://localhost:3000",
  });
  const page = await context.newPage();
  page.setDefaultTimeout(test.info().project.name === "movil" ? 45000 : 10000);
  await page.goto("token" in entry ? "/alta?invite="+entry.token : "/alta");
  await page.getByLabel("Nick", { exact: true }).fill(nick);
  await page.getByLabel("Correo").fill(nick + "@example.test");
  await page.getByLabel("Contraseña").fill("CuentaDePrueba123!");
  if("name" in entry){
    await page.getByLabel("Fecha de fundación").fill("2020-03-14");
    await page.getByLabel("Nombre del club").fill(entry.name);
    await page.getByLabel("Siglas").fill(entry.tag);
    await page.getByLabel("Presentación del equipo").fill("Club con cinco titulares para el circuito.");
    await page.getByLabel("Juego principal").selectOption({label:"VALORANT"});
  }
  await page.getByRole("button",{name:"name" in entry?"Registrar club":"Activar cuenta y unirme"}).click();
  await expect(page).toHaveURL(/\/equipo/);
  return page;
}
test("torneo nuevo desde el alta de equipos hasta los trofeos", async ({
  browser,
  page,
}) => {
  test.setTimeout(test.info().project.name==="movil"?480000:180000);
  page.setDefaultTimeout(test.info().project.name === "movil" ? 45000 : 10000);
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
  const form = page.locator('form').filter({has: page.getByRole('button', {name: 'Crear y abrir inscripción'})});
  await expect(form.locator('[name="format"]')).toHaveValue("champions");
  await expect(form.locator('[name="slots"]')).toHaveValue("16");
  await openTournament(page, "Champions " + suffix, "Liga " + suffix, 4, 16);
  const health = await page.request.get("/api/health?ready&details");
  expect(await health.json()).toHaveProperty("outbox");
  const anonymous = await browser.newContext({baseURL:test.info().project.use.baseURL ?? process.env.E2E_BASE_URL ?? "http://localhost:3000"});
  expect(await (await anonymous.request.get("/api/health?ready&details")).json()).toEqual({status:"ready"});
  await anonymous.close();
  // El panel crea Champions. Las ediciones anteriores de eliminación directa
  // deben seguir admitiendo inscripciones, check-in y resultados.
  const url = new URL(process.env.DATABASE_URL!);
  if (!url.pathname.endsWith("_e2e")) throw Error("Se requiere la base E2E.");
  const db = createDb(url.href);
  try {
    const game = await db.query.games.findFirst({ where: (g, {eq}) => eq(g.slug, "valorant") });
    const admin = await db.query.users.findFirst({ where: (u, {eq}) => eq(u.email, process.env.ADMIN_EMAIL!) });
    if (!game || !admin) throw Error("Faltan los datos del piloto.");
    const inDays = (days: number) => new Date(Date.now() + days * 86400000);
    await createOpen(db, admin.id, {
      gameId: game.id, name, seasonName: season, slots: 4, format: "single", bestOf: 3, confirmFive: true,
      regulation: "Cinco titulares por club. Eliminación simple al mejor de tres.",
      registrationClosesAt: inDays(4), checkinClosesAt: inDays(5), startsAt: inDays(6),
      timezone: "Europe/Madrid",
    });
  } finally {
    await db.$client.end();
  }
  await page.reload();
  const card = page.locator("article").filter({has: page.getByRole("heading", {name, exact: true})});
  const publicPath = (await card
    .getByRole("link", { name: "Ver ficha pública" })
    .getAttribute("href"))!;
  const captains: Page[] = [];
  const chatPlayers: Page[] = [];
  for (let team = 0; team < 4; team++) {
    const nick = "cap" + team + suffix,
      captain = await signup(browser, nick, {name:"Club "+team+" "+suffix,tag:"C"+team});
    captains.push(captain);
    await expect(captain.getByText("En revisión",{exact:true})).toBeVisible();
    await captain.goto(publicPath);
    await captain.getByRole("link",{name:"Inscribir mi equipo"}).click();
    await expect(captain.getByText("Tu acceso de miembro requiere un club admitido o un canal verificado.",{exact:true})).toBeVisible();
    await expect(captain.getByRole("button",{name:"Confirmar inscripción"})).toHaveCount(0);
    await page.goto("/admin/solicitudes");
    const application=page.locator("form").filter({has:page.getByRole("heading",{name:"Club "+team+" "+suffix,exact:true})});
    await application.getByRole("button",{name:"Aprobar"}).click();
    await expect(page.getByText("Decisión guardada.",{exact:true})).toBeVisible();
    await expect(application).toHaveCount(0);
    await page.goto("/admin/torneos");
    await page.getByRole("navigation", { name: "Torneos por juego" }).getByRole("link", { name: /VALORANT/ }).click();
    await captain.goto("/equipo");
    for(let i=0;i<4;i++){
      const memberNick="j"+team+i+suffix;
      await captain.goto("/equipo");
      await captain.getByLabel("Correo del jugador").fill(memberNick+"@example.test");
      await captain.getByRole("button",{name:"Generar invitación"}).click();
      const card=captain.locator("div.op-card").filter({has:captain.getByText(memberNick+"@example.test",{exact:true})});
      const code=await card.locator("code").innerText();
      const member=await signup(browser,memberNick,{token:code});
      await expect(
        member.getByRole("heading", { name: "Club " + team + " " + suffix }),
      ).toBeVisible();
      if(i===0 && (team===1 || team===2)) chatPlayers.push(member);
      else await member.context().close();
    }
    await captain.goto(publicPath);
    await captain.getByRole("link", { name: "Inscribir mi equipo" }).click();
    await captain.getByRole("link",{name:/Firmar en la ficha/}).click();
    await captain.getByLabel("Nombre y apellidos del representante").fill("Representante de ensayo "+team);
    await captain.getByLabel("Confirma tu contraseña").fill("CuentaDePrueba123!");
    await captain.locator('input[name="accept"]').check();
    await captain.getByRole("button",{name:"Firmar la normativa del club"}).click();
    await expect(captain.getByRole("link",{name:"Descargar justificante"})).toBeVisible();
    const proofUrl = await captain.getByRole("link",{name:"Descargar justificante"}).getAttribute("href");
    const proof = await captain.request.get(proofUrl!);
    expect((await proof.json()).representante).toBe("Representante de ensayo "+team);
    if (team === 0) {
      const visitor = await browser.newContext({baseURL: test.info().project.use.baseURL, ignoreHTTPSErrors:test.info().project.use.ignoreHTTPSErrors});
      expect((await visitor.request.get(proofUrl!)).status()).toBe(404);
      expect((await page.request.get(proofUrl!)).status()).toBe(200);
      await visitor.close();
    }
    await captain.getByRole("link",{name:"Continuar inscripción"}).click();
    await expect(captain.getByRole("button",{name:"Confirmar inscripción"})).toBeVisible();
    if(team===0){
      await captain.getByRole("button",{name:"Confirmar inscripción"}).click();
      await expect(captain.getByText(/Cuentas pendientes: .*Riot ID y X/)).toBeVisible();
    }
    await seedTestIdentities([nick,...Array.from({length:4},(_,i)=>"j"+team+i+suffix)]);
    await captain.bringToFront();
    await captain.reload();
    await captain
      .getByRole("button", { name: "Confirmar inscripción" })
      .click();
    await expect(
      captain.getByText("Club inscrito.", { exact: true }),
    ).toBeVisible();
  }
  await page.bringToFront();
  await card.getByRole("button", { name: /Cerrar inscripción/ }).click();
  await expect(
    card.getByRole("button", { name: /publicar cuadro/ }),
  ).toBeVisible();
  for (const c of captains.slice(0, 3)) {
    await c.goto("/equipo");
    await c.getByRole("link", { name: /Ir al check-in del torneo/ }).click();
    await c.getByRole("button", { name: "Confirmar asistencia" }).click();
    await expect(c.locator("#check-in strong").filter({hasText: "Asistencia confirmada"})).toBeVisible();
  }
  await expect(card.getByRole("button", { name: /publicar cuadro/ })).toBeDisabled();
  await page.bringToFront();
  await card.getByText("Cerrar check-in antes de tiempo",{exact:true}).click();
  await card.getByLabel("Motivo del cierre anticipado").fill("Cierre autorizado para el ensayo del cuadro.");
  await card.getByRole("checkbox",{name:/Confirmo el cierre/}).check();
  await card.getByRole("button",{name:"Confirmar cierre anticipado"}).click();
  await expect(
    card.getByRole("link", { name: /Dirigir partidos/ }),
  ).toBeVisible();
  const visitor = await browser.newPage({
    viewport: test.info().project.use.viewport,
    isMobile: test.info().project.use.isMobile,
    hasTouch: test.info().project.use.hasTouch,
    ignoreHTTPSErrors: test.info().project.use.ignoreHTTPSErrors,
    baseURL: test.info().project.use.baseURL ?? process.env.E2E_BASE_URL ?? "http://localhost:3000",
  });
  await visitor.goto(publicPath);
  await visitor.getByRole("navigation",{name:"Secciones del torneo"}).getByRole("link",{name:"Participantes"}).click();
  await expect(
    visitor.locator(".entrant-list").getByText("Sin check-in (cierre anticipado)", { exact: false }),
  ).toBeVisible();
  await visitor.goto(publicPath+"?vista=cuadro");
  const publicFixture = visitor.locator(".fase-viewer").getByRole("link",{name:"Ver encuentro ↗"}).first();
  await publicFixture.click();
  await expect(visitor.locator(".scoreboard-title")).toBeVisible();
  await expect(visitor.getByRole("heading",{name:"Alineaciones"})).toBeVisible();
  await expect(visitor.getByRole("link",{name:/chat/i})).toHaveCount(0);
  const publicId = new URL(visitor.url()).pathname.split("/").at(-1);
  await visitor.goto("/cuenta/partidos/"+publicId);
  await expect(visitor).toHaveURL(new RegExp("/partidos/" + publicId + "$"));
  await expect(visitor.getByRole("log")).toHaveCount(0);
  await page.goto("/admin/partidos");
  const match = page
    .locator("div.border-b")
    .filter({ hasText: name })
    .filter({ has: page.getByRole("button", { name: "Iniciar partido" }) })
    .last();
  async function confirmFive(p:Page){
    await p.bringToFront();
    await p.goto(publicPath+"?vista=cuadro");
    const links=p.locator(".fase-viewer").getByRole("link",{name:/chat/i});await links.first().waitFor();const rooms=await links.evaluateAll(nodes=>nodes.map(n=>n.getAttribute("href")!));
    for(const path of rooms){await p.goto(path);const confirm=p.getByRole("button",{name:"Confirmar cinco"});if(await confirm.count()){await confirm.click();await expect(p.getByText("Decisión guardada.")).toBeVisible();return}}
    throw Error("No hay partido pendiente para la capitanía.");
  }
  await confirmFive(captains[1]);await confirmFive(captains[2]);
  await page.bringToFront();
  await match.getByRole("button", { name: "Iniciar partido" }).click();
  await expect(
    page.getByText("Partido en juego.", { exact: true }),
  ).toBeVisible({timeout:30000});
  const [writer,reader]=chatPlayers;
  await writer.goto(publicPath+"?vista=cuadro");
  const viewer = writer.locator(".fase-viewer");
  await expect(viewer).toBeVisible();
  await viewer.getByRole("link",{name:"Chat con el rival ↗",exact:true}).click();
  await expect(writer.getByRole('heading',{name:'Chat del partido'})).toBeVisible();
  const roomPath=new URL(writer.url()).pathname;
  await reader.goto(roomPath);
  await expect(reader.getByRole("heading",{name:"Chat del partido"})).toBeVisible();
  await writer.getByLabel("Mensaje para ambos equipos").fill("Estamos listos "+suffix);
  // A refresh while offline must not navigate away or lose the draft.
  await writer.context().setOffline(true);
  try {
    await expect(writer.locator("#chat")).toContainText("Conexión interrumpida");
    await writer.evaluate(() => document.dispatchEvent(new Event("visibilitychange")));
  } finally {
    await writer.context().setOffline(false);
  }
  await expect(writer.locator("#chat")).not.toContainText("Conexión interrumpida", {timeout:15000});
  await expect(writer.getByLabel("Mensaje para ambos equipos")).toHaveValue("Estamos listos "+suffix);
  await writer.getByRole("button",{name:"Enviar",exact:true}).click();
  await expect(reader.getByRole("log")).toContainText("Estamos listos "+suffix,{timeout:15000});
  await reader.getByLabel("Mensaje para ambos equipos").fill("Recibido "+suffix);
  await reader.getByRole("button",{name:"Enviar",exact:true}).click();
  await expect(writer.getByRole("log")).toContainText("Recibido "+suffix,{timeout:15000});
  await writer.reload();
  await expect(writer.getByRole("log")).toContainText("Estamos listos "+suffix);
  await captains[0].goto(roomPath);
  await expect(captains[0].getByRole("log")).toHaveCount(0);
  await visitor.goto(roomPath);
  await expect(visitor.getByRole("log")).toHaveCount(0);
  // Con tres confirmados el primer cabeza de serie pasa directamente a la final.
  await captains[1].goto("/jugadores/cap1"+suffix);
  await captains[1].getByRole("link",{name:/Gestionar resultado/}).click();
  const proposal = captains[1]
    .locator("form")
    .filter({
      has: captains[1].getByRole("button", { name: "Enviar resultado" }),
    });
  const evidencia = captains[1].locator("form").filter({has:captains[1].getByRole("button",{name:"Subir captura"})});
  await evidencia.locator("[name=caption]").fill("Marcador de ensayo del Open");
  await evidencia.locator("[name=image]").setInputFiles({name:"marcador.png",mimeType:"image/png",buffer:await captains[1].locator(".scoreboard-title").screenshot()});
  await evidencia.getByRole("button",{name:"Subir captura",exact:true}).click();
  await expect(captains[1].getByText("Captura guardada.",{exact:true})).toBeVisible();
  await proposal.locator('[name="scoreA"]').fill("2");
  await proposal.locator('[name="scoreB"]').fill("0");
  await proposal.getByRole("button").click();
  await expect(captains[1].getByText(/Resultado enviado/)).toBeVisible();
  await captains[2].goto(roomPath);
  await captains[2].getByText("Reclamar acta",{exact:true}).click();
  await captains[2]
    .getByLabel("Motivo",{exact:true})
    .fill("Solicito revisión del segundo mapa.");
  await captains[2].getByLabel("Evidencia opcional",{exact:true}).fill("Acta de mapa de prueba");
  await captains[2].getByRole("button", { name: "Enviar reclamación" }).click();
  await expect(
    captains[2].getByText("Reclamación enviada al árbitro."),
  ).toBeVisible();
  await page.bringToFront();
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
  await dispute.getByRole("button",{name:"Resolver y firmar"}).click();
  await expect(
    page.getByText(/Reclamación resuelta. El resultado/),
  ).toBeVisible({timeout:20000});
  await reader.reload();
  await expect(reader.getByText(/Resultado oficial. Puedes consultar/)).toBeVisible();
  await expect(reader.getByRole("textbox", { name: "Mensaje para ambos equipos" })).toHaveCount(0);
  const fixturePath = roomPath;
  await visitor.clock.install();
  await visitor.goto(fixturePath);
  await expect(visitor.getByText("Estadísticas individuales pendientes del acta.")).toBeVisible();
  const officialSheet = await page.context().newPage();
  await officialSheet.goto("/admin" + roomPath + "/rendimiento");
  const fields = officialSheet.locator(".performance-entry fieldset");
  for (const [index, counts] of [[0, [0,0,2]],[1,[4,2,2]]] as const) {
    const row = fields.nth(index).locator(".performance-line").first();
    for (const [column, value] of counts.entries()) {
      await row.locator('input[type="number"]').nth(column).fill(String(value));
    }
  }
  await officialSheet.getByRole("button",{name:"Guardar estadísticas"}).click();
  await officialSheet.waitForURL(url=>url.searchParams.has("ok"));
  await officialSheet.close();
  await visitor.bringToFront();
  await visitor.clock.fastForward(31000);
  const stats = visitor.locator(".squad-card");
  await expect(stats.nth(0).getByText("S/M",{exact:true})).toBeVisible();
  await expect(stats.nth(1).getByRole("cell",{name:"3",exact:true})).toBeVisible();
  await expect(stats.nth(0).getByRole("cell",{name:"0",exact:true})).toHaveCount(2);
  await expect(stats.nth(1).getByRole("cell",{name:"—",exact:true}).first()).toBeVisible();
  for(const player of chatPlayers)await player.context().close();
  await confirmFive(captains[0]);await confirmFive(captains[1]);
  await page.bringToFront();
  await match.getByRole("button", { name: "Iniciar partido" }).click();
  await expect(page.getByText("Partido en juego.", { exact: true })).toBeVisible({timeout:20000});
  await captains[0].goto("/jugadores/cap0"+suffix);
  await captains[0].getByRole("link",{name:/Gestionar resultado/}).click();
  const finalForm = captains[0]
    .locator("form")
    .filter({
      has: captains[0].getByRole("button", { name: "Enviar resultado" }),
    });
  await finalForm.locator('[name="scoreA"]').fill("2");
  await finalForm.locator('[name="scoreB"]').fill("0");
  const inbox=captains[1];
  await inbox.goto("/jugadores/cap1"+suffix);
  await inbox.getByRole("button",{name:/^Avisos,/}).click();
  const puedeMedirSonido=await inbox.evaluate(()=>typeof OscillatorNode!=="undefined" && typeof AudioContext!=="undefined");
  if(puedeMedirSonido)await inbox.evaluate(()=>{
    const original=OscillatorNode.prototype.start;
    document.documentElement.dataset.tones="0";
    OscillatorNode.prototype.start=function(...args){
      document.documentElement.dataset.tones=String(Number(document.documentElement.dataset.tones)+1);
      return original.apply(this,args);
    };
  });
  await inbox.getByRole("button",{name:"Activar sonido"}).click();
  if(puedeMedirSonido)await expect(inbox.locator("html")).toHaveAttribute("data-tones","1");
  await finalForm.getByRole("button").click();
  await expect(captains[0].getByText(/Resultado enviado/)).toBeVisible();
  await inbox.bringToFront();
  const notice=inbox.locator(".player-inbox a").filter({hasText:"Resultado por validar"}).and(inbox.locator('a[href="'+new URL(captains[0].url()).pathname+'"]'));
  await expect(notice).toBeVisible({timeout:20000});
  if(puedeMedirSonido)await expect(inbox.locator("html")).toHaveAttribute("data-tones","2");
  await notice.click();
  await captains[1].bringToFront();
  await captains[1]
    .getByRole("button", { name: "Confirmar resultado" })
    .click();
  await expect(captains[1].getByText(/Resultado confirmado/)).toBeVisible();
  await page.bringToFront();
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
  const seasonFilter = visitor.locator('select[name="temporada"]');
  if (await seasonFilter.isVisible()) {
    const option = seasonFilter.getByRole("option").filter({hasText:season});
    await seasonFilter.selectOption((await option.getAttribute("value"))!);
    await visitor.getByRole("button",{name:"Ver clasificación"}).click();
    await visitor.waitForURL(url=>url.searchParams.has("temporada"));
  }
  await expect(visitor.getByText("Club 0 " + suffix).first()).toBeVisible();
  await visitor.goto("/jugadores/cap0" + suffix);
  await expect(
    visitor.getByText("Campeón de temporada", { exact: true }).first(),
  ).toBeVisible();
  const owner=captains[0],handle="f1test"+suffix;
  await owner.bringToFront();
  await owner.goto("/cuenta/conexiones");
  const social=owner.locator("section.op-card").filter({has:owner.getByRole("heading",{name:"X / Twitter",exact:true})});
  await social.getByLabel("Usuario de X").fill(handle);
  await social.getByRole("checkbox").check();
  await social.getByRole("button",{name:"Solicitar verificación"}).click();
  await expect(social.locator("code")).toBeVisible();
  const proof=await social.locator("code").innerText();
  const accounts = visitor.locator("section").filter({
    has: visitor.getByRole("heading", { name: "Cuentas conectadas", exact: true }),
  }).last();
  await visitor.reload();
  await expect(accounts).not.toContainText("@"+handle);
  await page.bringToFront();
  await page.goto("/admin/usuarios");
  const review=page.locator("form").filter({hasText:proof});
  await review.getByRole("button",{name:"Confirmar código"}).click();
  await expect(page.getByText("Revisión guardada.")).toBeVisible();
  await visitor.reload();
  await expect(accounts).toContainText("@"+handle);
  await owner.reload();
  await social.getByRole("button",{name:"Ocultar identificador público"}).click();
  await expect(owner.getByText("Visibilidad actualizada.")).toBeVisible();
  await visitor.reload();
  await expect(accounts).not.toContainText("@"+handle);
  for (const c of captains) await c.context().close();
  await visitor.close();
  await openTournament(page, "Segundo " + suffix, "Siguiente " + suffix, 12, 40);
});
