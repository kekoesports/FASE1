import {chromium,devices} from "@playwright/test";
import {mkdirSync} from "node:fs";
const phase=process.argv[2];
if(!["antes","despues"].includes(phase)) throw Error("Elige antes o despues");
const base=new URL(process.env.E2E_BASE_URL??"");
if(base.hostname!=="127.0.0.1")throw Error("Solo ensayo local");
const dir="docs/qa/correcciones/"+phase;
mkdirSync(dir,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH});
try{
for(const mobile of [false,true]){
 const p=await browser.newPage({baseURL:base.origin,...(mobile?devices["Pixel 7"]:{}),viewport:mobile?{width:390,height:844}:{width:1440,height:900},deviceScaleFactor:1,reducedMotion:"reduce"});
 const cases=[
 ["acceso","/entrar","main form"],["reglas","/valorant/normativa","#art-1"],["plantilla","/counter-strike-2/normativa","#art-1"],
 ["edicion","/valorant/torneos/open-b07429-2f55baea","section:has(> h2:text-is('Reglamento de la edición'))"],
 ["privacidad","/privacidad","section:has(h2:text-is('Titular y contacto'))"],["derechos","/contacto","main form"],
 ["contraste","/valorant/general","a:text-is('Ver el cuadro')"],["portada","/","main"],["pie","/","footer"],
 ["sesion","/cuenta","main"],["admin","/admin","h1"],["cierre","/admin/torneos","article:has(button[value=bracket])"],["formatos","/admin/torneos","select[name=format]"],["soporte","/admin/soporte","h1"]
 ];
 if(phase==="despues")cases.push(["recuperar","/recuperar","main form"]);
 for(const [key,route,selector] of cases){
   if(key==="sesion"){await p.goto("/entrar?next=/cuenta");await p.getByLabel("Correo").fill(process.env.ADMIN_EMAIL);await p.getByLabel("Contraseña").fill(process.env.ADMIN_PASSWORD);await p.getByRole("button",{name:"Entrar",exact:true}).click();await p.waitForURL(u=>u.pathname==="/cuenta");}
   await p.goto(route);await p.evaluate(()=>document.fonts.ready);
   let el=p.locator(selector).first();
   if(key==="cierre"&&phase==="despues"){const details=el.locator("details").filter({hasText:"Cerrar check-in antes de tiempo"});if(await details.count()){await details.locator("summary").click();el=details;}}
   if(await el.count()&&key!=="portada")await el.evaluate(n=>n.scrollIntoView({block:"center"}));
   await p.screenshot({path:dir+"/"+key+"-"+(mobile?"movil":"pc")+".png"});
 }
 await p.close();
}
}finally{await browser.close();}

