import {test,expect} from "@playwright/test";
import {spawnSync} from "node:child_process";
import {randomUUID} from "node:crypto";
import {writeFileSync,mkdirSync} from "node:fs";
test("ADMIN organiza los formatos disponibles y publica el cuadro",async({page},info)=>{
 await page.goto("/entrar?next=/admin/torneos");await page.getByLabel("Correo").fill(process.env.ADMIN_EMAIL!);await page.getByLabel("Contraseña").fill(process.env.ADMIN_PASSWORD!);await page.getByRole("button",{name:"Entrar",exact:true}).click();
 await page.waitForURL(u=>u.pathname==="/admin/torneos");page.setDefaultTimeout(12000);
 const results=[];mkdirSync("docs/qa/evidencias",{recursive:true});
 for(const [format,count,bo] of [["single",8,1],["single",13,5],["gsl",4,3],["groups",4,3]] as const){
  await page.goto("/admin/torneos");const f=page.locator("form").filter({has:page.getByRole("button",{name:"Crear y abrir inscripción"})});
  const title="QA "+format+" "+count+" "+randomUUID().slice(0,8);
  await f.getByLabel("Nombre del torneo").fill(title);await f.locator("[name=gameId]").selectOption({label:"VALORANT"});
  await f.getByLabel("Nombre de la nueva temporada").fill(title);
  await f.locator("[name=slots]").fill(String(format==="single"?count:13));await f.locator("[name=format]").selectOption(format);
  await expect(f.locator("[name=slots]")).toHaveValue(String(count));
  if(format!=="single")await expect(f.locator("[name=slots]")).not.toBeEditable();
  await f.locator("[name=bestOf]").selectOption(String(bo));await f.locator("[name=confirmFive]").uncheck();
  for(const [i,key] of ["close","checkin","start"].entries())await f.locator("[name="+key+"]").fill(new Date(Date.now()+(i+2)*86400000).toISOString().slice(0,16));
  await f.getByLabel("Reglamento de esta edición").fill("Reglamento ficticio para validar los resultados y la progresión.");await f.getByRole("button",{name:"Crear y abrir inscripción"}).click();
  const card=page.locator("article").filter({has:page.getByRole("heading",{name:title,exact:true})});
  const path=await card.getByRole("link",{name:"Ver ficha pública"}).getAttribute("href");expect(path).toBeTruthy();
  const r=spawnSync(process.execPath,["--import","tsx","e2e/qa/simular-formato.ts",path!.split("/").at(-1)!,String(count)],{encoding:"utf8"});
  expect(r.status,r.stderr).toBe(0);results.push(JSON.parse(r.stdout.trim()));
  await page.goto(path+"?vista=cuadro");await expect(page.getByText("Finalizado",{exact:true}).first()).toBeVisible();
  await page.locator("#edicion").scrollIntoViewIfNeeded();await page.screenshot({path:"docs/qa/evidencias/"+info.project.name+"-"+format+"-"+count+".png"});
  writeFileSync("docs/qa/evidencias/formatos-"+info.project.name+".json",JSON.stringify(results,null,2));
 }
});
