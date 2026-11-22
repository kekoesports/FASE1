import {test,expect,type Page} from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import {mkdirSync,writeFileSync} from "node:fs";
import postgres from "postgres";
const dir="docs/qa/correcciones/pruebas";
mkdirSync(dir,{recursive:true});
export async function login(p:Page,email:string,password:string,next="/cuenta"){
  await p.goto("/entrar?next="+encodeURIComponent(next));
  await p.getByLabel("Correo").fill(email);await p.getByLabel("Contraseña").fill(password);
  await p.getByRole("button",{name:"Entrar",exact:true}).click();
  await p.waitForURL(u=>u.pathname===next);
}
test("Auditoría por pantalla y rol",async({page},info)=>{
  const sql=postgres(process.env.DATABASE_URL!,{max:1});
  const [m]=await sql`select id from matches where status='official' and reg_a_id is not null and reg_b_id is not null limit 1`;
  const [t]=await sql`select id from tournaments where status='registration' limit 1`;
  const [n]=await sql`select id,slug from news where status='published' limit 1`;
  await sql.end();
  const publicas=["/","/entrar","/alta","/clubes","/clubes/atalaya-esports","/jugadores","/jugadores/noa7","/jugadores/aitz","/sobre-nosotros","/contacto","/convivencia","/creadores","/creadores/retos/999999","/partners","/media-kit","/estadisticas","/normativa-general","/noticias","/noticias/"+n.slug,"/cookies","/aviso-legal","/privacidad","/pagina-qa-inexistente","/partidos/"+m.id,"/valorant/torneos/val-open-1",...["cuadro","participantes","estadisticas"].map(v=>"/valorant/torneos/val-open-1?vista="+v),...["valorant","counter-strike-2","league-of-legends"].flatMap(g=>["","/general","/torneos","/normativa","/clasificacion","/calendario","/estadisticas","/actualizaciones"].map(tab=>"/"+g+tab))];
  const panel=["","/accesos","/banners","/clasificacion","/comunidades","/creadores-invitados","/emisiones","/juegos","/normativa","/noticias","/noticias/nueva","/noticias/"+n.id,"/noticias/"+n.id+"/vista-previa","/partidos","/partidos/"+m.id+"/acta","/partidos/"+m.id+"/rendimiento","/patrocinadores","/propuestas","/recompensas","/servidores","/solicitudes","/soporte","/torneos","/usuarios"].map(s=>"/admin"+s);
  const report:object[]=[];let count=0;
  for(const [role,paths] of [["visitante",publicas],["capitana",["/cuenta","/cuenta/conexiones","/cuenta/inscribir/"+t.id,"/equipo","/recompensas","/cuenta/kekos"]],["admin",panel]] as const){
    if(role!=="visitante"){await page.context().clearCookies();await login(page,role==="admin"?"admin@fase1.test":"vega@fase1.test",role==="admin"?"Admin1234!":"Vega1234!");}
    for(const path of paths){
      const res=await page.goto(path,{waitUntil:"domcontentloaded"});await page.locator("body").waitFor();
      if(role==="admin")expect(new URL(page.url()).pathname).toBe(path);
      const axe=await new AxeBuilder({page}).withTags(["wcag2a","wcag2aa","wcag21a","wcag21aa"]).analyze();
      expect(axe.violations.filter(v=>v.id==="label-content-name-mismatch"),path).toEqual([]);
      if(path==="/admin/noticias"||path.endsWith("/general"))expect(axe.violations.filter(v=>v.id==="color-contrast"),path).toEqual([]);
      const dom=await page.evaluate(()=>({width:innerWidth,overflow:document.documentElement.scrollWidth>innerWidth+1,title:document.title,h1:[...document.querySelectorAll("h1")].map(h=>h.textContent),lang:document.documentElement.lang,description:document.querySelector('meta[name="description"]')?.getAttribute("content"),og:document.querySelector('meta[property="og:title"]')?.getAttribute("content")}));
      if(path==="/admin/patrocinadores")expect(dom.overflow,"Selector de ubicación dentro del panel").toBe(false);
      report.push({role,path,final:new URL(page.url()).pathname,status:res?.status(),...dom,axe:axe.violations.map(v=>({id:v.id,impact:v.impact,count:v.nodes.length,example:v.nodes[0]?.target})),manual:axe.incomplete.map(v=>v.id)});
      if(dom.overflow||["/entrar","/alta","/privacidad","/valorant/normativa","/admin/torneos","/pagina-qa-inexistente"].includes(path)){
        const name=path.slice(1).replaceAll("/","-").replaceAll("?","-")||"home";
        if(path==="/privacidad")await page.getByText(/Buzón de privacidad pendiente/).first().scrollIntoViewIfNeeded();
        await page.screenshot({path:dir+"/"+info.project.name+"-"+name+".png"});
      }
      count++;writeFileSync(dir+"/pantallas-"+info.project.name+".json",JSON.stringify(report,null,1));
    }
  }
  expect(count).toBeGreaterThan(70);
});
test("Una invitación tiene entrada propia y los formularios vacíos conservan el foco",async({page})=>{
  await page.goto("/alta");await expect(page.locator("h1")).toBeVisible();
  await page.goto("/alta?invite=00000000000000000000000000000000");
  const enviar=page.getByRole("button",{name:/Activar cuenta/});await enviar.click();
  expect(await page.locator("input:invalid").count()).toBeGreaterThan(0);
  await page.goto("/entrar");if(test.info().project.name==="escritorio"){await page.keyboard.press("Tab");await expect(page.getByRole("link",{name:"Saltar al contenido"})).toBeFocused();}else{await page.getByLabel("Correo").tap();await expect(page.getByLabel("Correo")).toBeFocused();}
  await page.emulateMedia({reducedMotion:"reduce"});await page.goto("/");
  expect(await page.evaluate(()=>matchMedia("(prefers-reduced-motion: reduce)").matches)).toBe(true);
});
