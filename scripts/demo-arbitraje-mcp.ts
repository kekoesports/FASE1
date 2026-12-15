// Ejecutar con la demo local detenida. Crea un único cruce de ensayo en su base privada.
import sharp from "sharp";
import { eq } from "drizzle-orm";
import { createDb } from "../src/db";
import * as s from "../src/db/schema";
import { previewDatabase,previewRoles } from "../src/lib/creator-demo";
import { reportResult } from "../src/lib/competition";

const db=createDb(previewDatabase);
try {
  await db.transaction(async tx=>{
    const slug="ensayo-arbitraje-mcp";
    if ((await tx.select({id:s.tournaments.id}).from(s.tournaments).where(eq(s.tournaments.slug,slug))).length) return;
    const [game]=await tx.select().from(s.games).where(eq(s.games.slug,"league-of-legends"));
    const [oxygen]=await tx.select().from(s.clubs).where(eq(s.clubs.slug,"oxygen-gaming"));
    const [melilla]=await tx.select().from(s.clubs).where(eq(s.clubs.slug,"melilla-titans"));
    const [admin]=await tx.select().from(s.users).where(eq(s.users.email,previewRoles.organizacion.email));
    const now=new Date();
    const [t]=await tx.insert(s.tournaments).values({name:"Ensayo de arbitraje · MCP",slug,gameId:game.id,startsAt:now,registrationClosesAt:now,checkinClosesAt:now,slots:2,status:"live",points:{}}).returning();
    const [a,b]=await tx.insert(s.registrations).values([oxygen,melilla].map(c=>({clubId:c.id,tournamentId:t.id,status:"checked_in" as const,checkedInAt:now}))).returning();
    const [m]=await tx.insert(s.matches).values({tournamentId:t.id,round:1,position:1,bestOf:3,regAId:a.id,regBId:b.id,status:"live",scheduledAt:now}).returning();
    await reportResult(tx,{matchId:m.id,clubId:oxygen.id,scoreA:2,scoreB:1});
    await reportResult(tx,{matchId:m.id,clubId:melilla.id,scoreA:1,scoreB:2});
    const image=await sharp(Buffer.from('<svg width="760" height="250" xmlns="http://www.w3.org/2000/svg"><rect width="100%" height="100%" fill="#161a20"/><g fill="white" font-family="Arial" x="30"><text x="32" y="55" fill="#c2ff36" font-size="20">FASE1 / EVIDENCIA FICTICIA</text><text x="32" y="130" font-size="40">Oxygen  2 – 1  Melilla Titans</text><text x="32" y="195" font-size="21">Versión presentada por Oxygen · BO3</text></g></svg>')).webp().toBuffer();
    await tx.insert(s.matchShots).values({matchId:m.id,regA:a.id,regB:b.id,uploader:admin.id,caption:"Marcador de ensayo · versión de Oxygen",image:image.toString("base64")});
    console.log("Partido de ensayo",m.id);
  });
} finally {await db.$client.end();}
