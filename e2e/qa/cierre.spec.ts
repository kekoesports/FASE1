import {test,expect} from "@playwright/test";
import postgres from "postgres";
import {writeFileSync} from "node:fs";
test("Un cierre anticipado identifica al afectado sin declararlo ausente",async({page},info)=>{
 const db=postgres(process.env.DATABASE_URL!,{max:1});
 try{
 const [t]=await db`select t.id,t.name,t.slug,t.checkin_closes_at,g.slug as game,count(*) filter(where r.status='early_closed') as ausentes
 from tournaments t join registrations r on r.tournament_id=t.id join games g on g.id=t.game_id
 where t.checkin_closes_at>now() and t.status in ('live','finished') group by t.id,g.slug having count(*) filter(where r.status='early_closed')>0 order by t.id desc limit 1`;
 expect(t).toBeTruthy();
 const path="/"+t.game+"/torneos/"+t.slug+"?vista=participantes#edicion";
 await page.goto(path);const absent=page.locator(".entrant-list").getByText("Sin check-in (cierre anticipado)",{exact:false}).first();
 await expect(absent).toBeVisible();await absent.scrollIntoViewIfNeeded();await page.screenshot({path:"docs/qa/correcciones/despues/"+info.project.name+"-ausencia.png"});
 writeFileSync("docs/qa/correcciones/despues/cierre-"+info.project.name+".json",JSON.stringify({path,comprobado:new Date(),plazoPublicado:t.checkin_closes_at,ausentes:Number(t.ausentes)},null,2));
 }finally{await db.end();}
});
