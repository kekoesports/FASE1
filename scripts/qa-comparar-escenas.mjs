import {chromium,devices} from "@playwright/test";
import {readFileSync,writeFileSync,mkdirSync} from "node:fs";
const phase=process.argv[2];if(!["antes","despues"].includes(phase))throw Error("Elige antes o despues");
const before=phase==="antes", dir="docs/qa/correcciones/"+phase, base="http://127.0.0.1:"+(before?3420:3417);
const scenes=JSON.parse(readFileSync(".data/fix-escenas.json"));
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH});
mkdirSync(dir,{recursive:true});
for(const mobile of [false,true]){
 const device=mobile?"movil":"pc", p=await browser.newPage({baseURL:base,...(mobile?devices["Pixel 7"]:{}),viewport:mobile?{width:390,height:844}:{width:1440,height:900},deviceScaleFactor:1,reducedMotion:"reduce"});p.setDefaultTimeout(12000);
 async function login(role){
   await p.context().clearCookies();await p.goto("/entrar?next=/cuenta");
   await p.getByLabel("Correo").fill(role==="admin"?process.env.ADMIN_EMAIL:"vega@fase1.test");
   await p.getByLabel("Contraseña").fill(role==="admin"?process.env.ADMIN_PASSWORD:"Vega1234!");
   await p.getByRole("button",{name:"Entrar",exact:true}).click();await p.waitForURL(u=>u.pathname==="/cuenta");
 }
 async function capture(key,el){
   await el.first().waitFor({state:"visible"});await el.first().evaluate(n=>n.scrollIntoView({block:"center"}));await p.evaluate(()=>document.fonts.ready);
   await p.screenshot({path:dir+"/"+key+"-"+device+".png",animations:"disabled"});
 }
 await p.goto("/");await capture("portada",p.locator("h1"));
 await p.goto(scenes.completo);await capture("completo",before?p.locator("main h1"):p.getByRole("link",{name:/Plazas completas/}));
 await p.goto("/league-of-legends/normativa");await capture("riot",before?p.locator("#art-1"):p.getByText(/Riot Games/i).last());
 await p.goto("/contacto?tipo=derechos");await capture("derechos",p.locator("main form"));
 await login("captain");await p.goto("/cuenta");await capture("sesion",before?p.locator("main h1"):p.locator('main a[href*="derechos"]'));
 await p.goto("/equipo");const squad=p.locator("details").filter({has:p.locator("summary").filter({hasText:"Gestionar plantilla"})}).first();await squad.locator("summary").click();await capture("equipo",squad.locator("summary"));
 await p.goto(scenes.acta);await capture("acta",p.locator("#resultado"));
 await p.getByRole("button",{name:/Agente KEKO · Pedir ayuda/}).click();
 const desk=p.getByRole("region",{name:"Agente KEKO"}).first();await desk.getByRole("button",{name:/Expedientes/}).click();await desk.getByRole("button",{name:"Abrir reporte"}).click();await capture("adjunto",desk.getByLabel("Descripción"));
 await login("admin");await p.goto("/admin");await capture("admin",before?p.locator("main h1"):p.getByRole("link",{name:"Revisar privacidad"}));
 const titles={};for(const route of ["/admin/soporte","/admin/usuarios","/admin/torneos"]){await p.goto(route);titles[route]=await p.title();}
 writeFileSync(dir+"/titulos-"+device+".json",JSON.stringify(titles,null,2));
 const card=p.locator("article").filter({has:p.getByRole("heading",{name:"Copa Cantera · Check-in",exact:true})}).first();
 if(before)await capture("cierre",card);else{const disclosure=card.locator("summary").filter({hasText:"Cerrar check-in antes de tiempo"});await disclosure.click();await capture("cierre",disclosure);}
 const fmt=p.locator("select[name=format]");await fmt.selectOption("gsl");await capture("formatos",fmt);
 await p.goto("/admin/soporte");if(!before){const assist=p.getByText("Recuperar acceso de una capitanía",{exact:true});await assist.click();await capture("soporte",assist);}else await capture("soporte",p.locator("main h1"));
 if(!before){
  await p.goto("http://127.0.0.1:3419/",{timeout:45000});await capture("caida",p.getByRole("button",{name:"Volver a intentar"}));
 }
 await p.close();
}
await browser.close();
