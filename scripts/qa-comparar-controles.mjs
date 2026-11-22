import {chromium,devices} from "@playwright/test";
const b=await chromium.launch({executablePath:process.env.CHROME_PATH});
for(const phase of ["antes","despues"]) for(const mobile of [false,true]){
 const before=phase==="antes", device=mobile?"movil":"pc",p=await b.newPage({baseURL:"http://127.0.0.1:"+(before?3420:3422),...(mobile?devices["Pixel 7"]:{}),viewport:mobile?{width:390,height:844}:{width:1440,height:900},deviceScaleFactor:1,reducedMotion:"reduce"});p.setDefaultTimeout(12000);
 async function shot(key,el){await el.first().waitFor({state:"visible"});await el.first().evaluate(n=>n.scrollIntoView({block:"center"}));await p.evaluate(()=>document.fonts.ready);await p.screenshot({path:"docs/qa/correcciones/"+phase+"/"+key+"-"+device+".png",animations:"disabled"});}
 await p.goto("/valorant/torneos/val-open-1");await shot("trofeo",p.locator(".trophy-turn"));
 await p.goto("/entrar?next=/admin/noticias");await p.getByLabel("Correo").fill(process.env.ADMIN_EMAIL);await p.getByLabel("Contraseña").fill(process.env.ADMIN_PASSWORD);await p.getByRole("button",{name:"Entrar",exact:true}).click();await shot("noticias",p.getByRole("link",{name:"Nueva noticia",exact:true}));
 await p.goto("/admin/juegos");if(!before)await p.getByText("Convocatoria de nuevas ediciones",{exact:true}).first().click();await shot("config",before?p.getByRole("heading",{name:"Juegos",exact:true}):p.locator("input[name=bench]"));
 if(before){await p.goto("http://127.0.0.1:3421/",{timeout:60000});await shot("caida",p.getByRole("button",{name:/reload|try again/i}).or(p.getByRole("heading")).first());}
 await p.close();
}
await b.close();
