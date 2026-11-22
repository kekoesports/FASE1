import {test,expect} from "@playwright/test";
import {randomUUID} from "node:crypto";

test("el club registra su fundación y la fecha aparece tras la admisión",async({page,browser},info)=>{
  const suffix=randomUUID().slice(0,8);
  const name="Cantera de prueba "+suffix;
  await page.goto("/alta");
  await page.getByLabel("Nombre del club").fill(name);
  await page.getByLabel("Fecha de fundación").fill("2018-07-16");
  await page.getByLabel("Siglas").fill("CT");
  await page.getByLabel("Presentación del equipo").fill("Equipo ficticio para probar la fecha de fundación.");
  await page.getByLabel("Nick",{exact:true}).fill("CT"+suffix);
  await page.getByLabel("Correo").fill("fundacion"+suffix+"@example.test");
  await page.getByLabel("Contraseña").fill("CuentaDePrueba123!");
  await page.getByRole("button",{name:"Registrar club"}).click();
  await expect(page.getByText("En revisión",{exact:true})).toBeVisible();
  const admin=await browser.newPage({baseURL:info.project.use.baseURL,ignoreHTTPSErrors:info.project.use.ignoreHTTPSErrors});
  try {
    await admin.goto("/entrar?next=/admin/solicitudes");
    await admin.getByLabel("Correo").fill(process.env.ADMIN_EMAIL!);
    await admin.getByLabel("Contraseña").fill(process.env.ADMIN_PASSWORD!);
    await admin.getByRole("button",{name:"Entrar",exact:true}).click();
    await admin.locator("form").filter({has:admin.getByRole("heading",{name,exact:true})}).getByRole("button",{name:"Aprobar"}).click();
    await expect(admin.getByText("Decisión guardada.",{exact:true})).toBeVisible();
  } finally { await admin.close(); }
  await page.bringToFront();
  await page.goto("/clubes");
  await page.locator("main ul").getByRole("link",{name,exact:true}).click();
  await expect(page.getByText("Fundado el 16 de julio de 2018")).toBeVisible();
});
