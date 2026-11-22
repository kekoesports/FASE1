import {test,expect} from "@playwright/test";
import postgres from "postgres";
import {writeFileSync} from "node:fs";
test("Una ausencia puede hacerse definitiva antes del plazo anunciado",async({page},info)=>{
 const db=postgres(process.env.DATABASE_URL!,{max:1});
 try{
 const [t]=await db`select t.id,t.name,t.slug,t.checkin_closes_at,g.slug as game,count(*) filter(where r.status='no_show') as ausentes
 from tournaments t join registrations r on r.tournament_id=t.id join games g on g.id=t.game_id
 where t.checkin_closes_at>now() and t.status in ('live','finished') group by t.id,g.slug having count(*) filter(where r.status='no_show')>0 order by t.id desc limit 1`;
 expect(t).toBeTruthy();
 const path="/"+t.game+"/torneos/"+t.slug+"?vista=participantes#edicion";
 await page.goto(path);const absent=page.locator(".entrant-list").getByText("No presentado",{exact:false}).first();
 await expect(absent).toBeVisible();await absent.scrollIntoViewIfNeeded();await page.screenshot({path:"docs/qa/evidencias/"+info.project.name+"-ausencia.png"});
 writeFileSync("docs/qa/evidencias/cierre-"+info.project.name+".json",JSON.stringify({path,comprobado:new Date(),plazoPublicado:t.checkin_closes_at,ausentes:Number(t.ausentes)},null,2));
 }finally{await db.end();}
});
