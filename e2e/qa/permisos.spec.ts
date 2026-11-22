import {test,expect} from "@playwright/test";
import postgres from "postgres";
test("Una ficha de menor protege los datos también en la respuesta HTML y en la API pública",async({page,request})=>{
 const external=new Set<string>();
 page.context().on("request",r=>{const u=new URL(r.url());if(["http:","https:"].includes(u.protocol)&&!["127.0.0.1","localhost"].includes(u.hostname))external.add(u.origin);});
 for(const path of ["/","/privacidad","/cookies","/valorant/torneos/val-open-1"]){await page.goto(path);await page.evaluate(()=>document.fonts.ready);}
 expect([...external]).toEqual([]);expect(await page.context().cookies()).toEqual([]);
 const db=postgres(process.env.DATABASE_URL!,{max:1});
 const secret="QA-reservado-menor-4813";
 try{await db`update players set real_name=${secret} where nick='NoaQA' and is_minor`;}finally{await db.end();}
 for(const path of ["/jugadores/NoaQA","/jugadores","/api/soporte","/api/health?ready&details"]){
   const r=await request.get(path);expect(r.status()).toBe(200);const text=await r.text();
   expect(text).not.toContain(secret);expect(text).not.toContain("noaqa@example.test");
 }
 await page.goto("/jugadores/NoaQA");await expect(page.locator("h1")).toContainText(/NoaQA/i);
});
test("Staff revisa soporte y carece de las acciones reservadas a ADMIN",async({page})=>{
 await page.goto("/entrar?next=/admin/torneos");await page.getByLabel("Correo").fill("staff@fase1.test");await page.getByLabel("Contraseña").fill("Staff1234!");await page.getByRole("button",{name:"Entrar",exact:true}).click();await expect(page.getByRole("heading",{name:"Organizar torneos"})).toBeVisible();
 await expect(page.getByText("Cerrar check-in antes de tiempo",{exact:true})).toHaveCount(0);
 await page.goto("/admin/usuarios");await expect(page).toHaveURL(/\/admin\?error=/);await expect(page.locator("main")).not.toContainText("Usuarios y roles");
 await page.goto("/admin/soporte");await expect(page.getByText("Recuperar acceso de una capitanía",{exact:true})).toBeVisible();
 await page.context().clearCookies();await page.goto("/entrar?next=/admin");await page.getByLabel("Correo").fill("marcoqa@example.test");await page.getByLabel("Contraseña").fill("EnsayoLocalFASE1!");await page.getByRole("button",{name:"Entrar",exact:true}).click();
 await expect(page).toHaveURL(/\/cuenta/);
 await page.goto("/partidos/205");await expect(page.getByRole("button",{name:"Enviar resultado"})).toHaveCount(0);
});
