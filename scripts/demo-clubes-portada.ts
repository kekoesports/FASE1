import { and, asc, eq, isNull } from "drizzle-orm";
import type { DB } from "../src/db";
import * as s from "../src/db/schema";
import {registerClub, freezeRosters, checkIn, generateBracket} from "../src/lib/competition";

/** Escaparate local. Conserva los cambios de las capitanías y de redacción en reinicios posteriores. */
export async function seedClubEdition(db: DB) {
  await db.transaction(async tx => {
    const action="demo_clubes_portada_v1";
    if ((await tx.select({id:s.auditLog.id}).from(s.auditLog).where(eq(s.auditLog.action,action))).length) return;
    await tx.insert(s.games).values({slug:"rocket-league",name:"Rocket League",short:"RL",accent:"#72adff",sort:4}).onConflictDoNothing();
    const [val]=await tx.select().from(s.games).where(eq(s.games.slug,"valorant"));
    const [dimonix]=await tx.insert(s.clubs).values({slug:"dimonix",name:"DimoniX",tag:"DMNX",admission:"approved",partner:false}).onConflictDoNothing().returning();
    if (dimonix) for (const [i,nick] of ["Alba","Cobre","Brisa","Rayo","Marea"].entries()) {
      const [p]=await tx.insert(s.players).values({nick:"DMX_"+nick,mainGameId:val.id}).returning();
      await tx.insert(s.clubMembers).values({clubId:dimonix.id,gameId:val.id,playerId:p.id,role:i===0?"captain":"player"});
    }
    await tx.update(s.clubs).set({foundedOn:"2019-04-12"}).where(and(eq(s.clubs.slug,"atlas-five"),isNull(s.clubs.foundedOn)));
    const startsAt=new Date();
    startsAt.setUTCHours(18,0,0,0);
    const [cup]=await tx.insert(s.tournaments).values({name:"Invitacional de Clubes",slug:"invitacional-de-clubes",gameId:val.id,slots:4,bestOf:3,status:"registration",points:{},startsAt,
      registrationClosesAt:new Date(+startsAt-86400000),checkinClosesAt:new Date(+startsAt-3600000)}).returning();
    const registrationIds=[];
    for (const slug of ["oxygen-gaming","dimonix","korvax","melilla-titans"]) {
      const [club]=await tx.select().from(s.clubs).where(eq(s.clubs.slug,slug));
      const team=await tx.select({id:s.clubMembers.playerId}).from(s.clubMembers)
        .where(and(eq(s.clubMembers.clubId,club.id),eq(s.clubMembers.gameId,val.id),isNull(s.clubMembers.leftAt))).orderBy(asc(s.clubMembers.id)).limit(5);
      const reg=await registerClub(tx,{tournamentId:cup.id,clubId:club.id,starterIds:team.map(p=>p.id),now:new Date(+cup.registrationClosesAt-60000)});
      registrationIds.push(reg.id);
    }
    await freezeRosters(tx,cup.id,cup.registrationClosesAt);
    for (const id of registrationIds) await checkIn(tx,{registrationId:id,at:new Date(+cup.checkinClosesAt-60000)});
    await generateBracket(tx,cup.id,{at:new Date(+cup.checkinClosesAt+1)});
    for (const [slug,name,headline,lead,detail] of [
      ["dimonix","DimoniX","DimoniX debuta en el Invitacional de Clubes","El quinteto debuta en la edición de muestra en una semifinal al mejor de tres.","Alba y Cobre abren las rondas. Brisa, Rayo y Marea completan la alineación de esta convocatoria de ejemplo."],
      ["oxygen-gaming","Oxygen Gaming","Oxygen Gaming presenta su convocatoria","Oxygen Gaming se suma al cartel junto a DimoniX, KORVAX y Melilla Titans.","La capitanía anuncia su quinteto para una eliminatoria al mejor de tres. El equipo que gane dos mapas pasará a la final."],
      ["melilla-titans","Melilla Titans","Melilla Titans vuelve al cuadro de VALORANT","El club entra en las semifinales del invitacional.","La hoja del encuentro recoge la convocatoria. Cuando ambas capitanías confirmen el marcador, la ficha pública mostrará el resultado oficial."],
      ["korvax","KORVAX","KORVAX entra en el cartel del invitacional","KORVAX completa el grupo de cuatro clubes invitados.","La serie comienza con las dos semifinales. Los aficionados pueden seguir cada cruce desde el calendario mensual y abrir el cuadro para conocer al siguiente rival."],
    ] as const) {
      await tx.insert(s.news).values({slug:slug+"-invitacional-clubes",title:headline,excerpt:lead,
        body:"## La convocatoria de "+name+"\n"+detail+"\n\n## Cómo seguir el torneo\nCuatro equipos, dos semifinales y una final al mejor de tres mapas. En el calendario puedes consultar los horarios de Madrid y abrir cada encuentro.\n\n## Sobre esta edición\nLas convocatorias, alineaciones y partidos pertenecen a la demostración local de FASE1.",
        section:"clubes",gameId:val.id,tournamentId:cup.id,publishAt:new Date(),status:"published"}).onConflictDoNothing();
      if(slug==="dimonix" || slug==="oxygen-gaming") await tx.insert(s.homeBanners).values({
        title:name+" en el circuito",description:"Sigue a su plantilla en el Invitacional de Clubes de VALORANT.",label:"Ver el club",href:"/clubes/"+slug,artwork:"/equipo-arena.webp",sort:slug==="dimonix"?30:40});
    }
    await tx.insert(s.auditLog).values({entity:"demo",action});
  });
}
