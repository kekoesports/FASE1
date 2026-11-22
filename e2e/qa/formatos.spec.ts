import {test,expect} from "@playwright/test";
import {spawnSync} from "node:child_process";
import {randomUUID} from "node:crypto";
import {writeFileSync,mkdirSync} from "node:fs";
test("ADMIN organiza los formatos disponibles y publica el cuadro",async({page},info)=>{
 await page.goto("/entrar?next=/admin/torneos");await page.getByLabel("Correo").fill(process.env.ADMIN_EMAIL!);await page.getByLabel("Contraseña").fill(process.env.ADMIN_PASSWORD!);await page.getByRole("button",{name:"Entrar",exact:true}).click();
 await page.waitForURL(u=>u.pathname==="/admin/torneos");page.setDefaultTimeout(12000);
 await page.goto("/counter-strike-2/normativa");const general=await page.locator("#art-1").innerText();
 let season:number|undefined;
 const results=[];mkdirSync("docs/qa/correcciones/pruebas",{recursive:true});
 for(const [format,count,bo] of [["single",8,1],["single",13,5],["gsl",4,3],["groups",4,3],["single",8,3],["single",8,5],["single",13,1],["single",13,3]] as const){
  const shared=format==="single"&&((count===8&&bo===1)||(count===13&&bo===5));
  await page.goto("/admin/torneos");const f=page.locator("form").filter({has:page.getByRole("button",{name:"Crear y abrir inscripción"})});
  const title="QA "+format+" "+count+" "+randomUUID().slice(0,8);
  await f.getByLabel("Nombre del torneo").fill(title);await f.locator("[name=gameId]").selectOption({label:"Counter-Strike 2"});
  if(shared&&season)await f.locator("[name=seasonId]").selectOption(String(season));else await f.getByLabel("Nombre de la nueva temporada").fill(title);
  if(format!=="single") for(const attempted of [8,13]){
    await f.locator("[name=format]").selectOption("single");await f.locator("[name=slots]").fill(String(attempted));await f.locator("[name=format]").selectOption(format);
    await expect(f.locator("[name=slots]")).toHaveValue("4");
  }
  await f.locator("[name=format]").selectOption("single");
  await f.locator("[name=slots]").fill(String(format==="single"?count:13));await f.locator("[name=format]").selectOption(format);
  await expect(f.locator("[name=slots]")).toHaveValue(String(count));
  if(format!=="single")await expect(f.locator("[name=slots]")).not.toBeEditable();
  await f.locator("[name=bestOf]").selectOption(String(bo));await f.locator("[name=confirmFive]").uncheck();
  for(const [i,key] of ["close","checkin","start"].entries())await f.locator("[name="+key+"]").fill(new Date(Date.now()+(i+2)*86400000).toISOString().slice(0,16));
  await f.getByLabel("Reglamento de esta edición").fill("Reglamento ficticio para validar los resultados y la progresión.");await f.getByRole("button",{name:"Crear y abrir inscripción"}).click();
  const card=page.locator("article").filter({has:page.getByRole("heading",{name:title,exact:true})});
  const path=await card.getByRole("link",{name:"Ver ficha pública"}).getAttribute("href");expect(path).toBeTruthy();
  const r=spawnSync(process.execPath,["--import","tsx","e2e/qa/simular-formato.ts",path!.split("/").at(-1)!,String(count),...(shared&&count===13?["--dos-jornadas"]:[])],{encoding:"utf8"});
  expect(r.status,r.stderr).toBe(0);const run=JSON.parse(r.stdout.trim());results.push(run);
  if(shared){season=run.season;if(count===13){await page.goto("/counter-strike-2/clasificacion?temporada="+season);await expect(page.getByText(run.leader,{exact:true}).first()).toBeVisible();}}
  await page.goto("/counter-strike-2/normativa");await expect(page.locator("#art-1")).toHaveText(general,{useInnerText:true});
  await page.goto(path!);await expect(page.getByText("Reglamento ficticio para validar los resultados y la progresión.",{exact:true})).toBeVisible();
  await page.goto(path+"?vista=cuadro");await expect(page.getByText("Finalizado",{exact:true}).first()).toBeVisible();
  await page.locator("#edicion").scrollIntoViewIfNeeded();await page.screenshot({path:"docs/qa/correcciones/pruebas/"+info.project.name+"-"+format+"-"+count+"-bo"+bo+".png"});
  writeFileSync("docs/qa/correcciones/pruebas/formatos-"+info.project.name+".json",JSON.stringify(results,null,2));
 }
});
