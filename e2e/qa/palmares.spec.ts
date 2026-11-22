import {expect,test} from "@playwright/test";
import postgres from "postgres";

test("Un visitante sigue al campeón desde una edición cerrada hasta su temporada y su trofeo",async({page})=>{
  const db=postgres(process.env.DATABASE_URL!,{max:1});
  try{
    const [edition]=await db`select t.slug,t.name,s.id as season,c.name as club,c.slug as club_slug,m.id as final
      from tournaments t join seasons s on s.id=t.season_id join matches m on m.tournament_id=t.id
      join registrations r on r.id=m.winner_reg_id join clubs c on c.id=r.club_id
      where t.name ~ '^Open [a-f0-9]{6}$' and t.status='finished'
      and exists(select 1 from standings_versions v where v.season_id=s.id)
      order by t.id desc,m.round desc limit 1`;
    expect(edition).toBeTruthy();
    await page.goto("/valorant/torneos/"+edition.slug+"?vista=cuadro");
    await expect(page.getByText("Finalizado",{exact:true}).first()).toBeVisible();
    await page.goto("/partidos/"+edition.final);
    await expect(page.locator("h1")).toContainText(edition.club);
    await page.goto("/valorant/clasificacion");
    await page.locator('select[name="temporada"]').selectOption(String(edition.season));
    await page.getByRole("button",{name:"Ver clasificación"}).click();
    await expect(page.getByText(edition.club,{exact:true}).first()).toBeVisible();
    await page.goto("/clubes/"+edition.club_slug);
    await expect(page.locator("h1")).toContainText(edition.club);
    const captain="cap0"+String(edition.name).split(" ")[1];
    await page.goto("/jugadores/"+captain);
    await expect(page.getByText("Campeón de temporada",{exact:true}).first()).toBeVisible();
  }finally{await db.end();}
});
