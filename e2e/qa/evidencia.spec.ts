import {test,expect} from "@playwright/test";
import {mkdirSync} from "node:fs";
const dir="docs/qa/evidencias";
test("Reproducir las fricciones públicas del piloto",async({browser},info)=>{
 mkdirSync(dir,{recursive:true});const mobile=info.project.name==="movil";
 const context=await browser.newContext({...info.project.use,baseURL:info.project.use.baseURL,ignoreHTTPSErrors:true,recordVideo:{dir:".data/qa-video",size:mobile?{width:390,height:844}:{width:960,height:600}}});
 const page=await context.newPage();page.setDefaultTimeout(10000);const video=page.video();
 try{
 await page.goto("/valorant/normativa");const article=page.locator("article #art-1");await article.scrollIntoViewIfNeeded();await expect(article).toContainText(/QA |Cinco titulares|Reglamento ficticio|Segundo |Open /);
 await page.screenshot({path:dir+"/"+info.project.name+"-reglamento-sustituido.png"});await page.waitForTimeout(900);
 await page.goto("/counter-strike-2/normativa");const limite=page.locator("#art-1");await expect(limite).toContainText("5 y 8");await limite.scrollIntoViewIfNeeded();await page.screenshot({path:dir+"/"+info.project.name+"-ocho.png"});
 await page.goto("/sobre-nosotros");const siete=page.getByText(/convoca entre cinco y siete/);await siete.scrollIntoViewIfNeeded();await page.screenshot({path:dir+"/"+info.project.name+"-siete.png"});
 await page.goto("/entrar");await page.getByLabel("Correo").fill("lucia@example.test");await page.getByLabel("Contraseña").fill("FicticiaError123");await page.getByRole("button",{name:"Entrar",exact:true}).click();await expect(page.getByText(/contraseña incorrectos/)).toBeVisible();
 await expect(page.getByRole("link",{name:/recuperar|olvid/i})).toHaveCount(0);await page.screenshot({path:dir+"/"+info.project.name+"-recuperacion.png"});await page.waitForTimeout(900);
 await page.goto("/privacidad");const legal=page.getByText(/Buzón de privacidad pendiente/);await legal.scrollIntoViewIfNeeded();await page.screenshot({path:dir+"/"+info.project.name+"-titular.png"});await page.waitForTimeout(700);
 }finally{await context.close();await video?.saveAs(dir+"/"+info.project.name+"-recorrido.webm");}
});
