import { and, eq, isNull } from "drizzle-orm";
import { getDb } from "@/db";
import { clubs, games, players, clubMembers, auditLog } from "@/db/schema";
import { requireUser, back } from "@/lib/guard";
import { attachMember } from "@/lib/club-access";
import { DomainError } from "@/lib/competition";

async function createSquad(f:FormData){
  "use server";
  const actor=await requireUser("/equipo");
  const club=Number(f.get("club")), game=Number(f.get("game")), captain=Number(f.get("captain"));
  if (!actor.player || ![club,game,captain].every(n=>Number.isSafeInteger(n)&&n>0)) back("/equipo","error","Revisa el club, el juego y la capitanía.");
  const actorPlayer=actor.player.id;
  try{
    await getDb().transaction(async tx=>{
      const [c]=await tx.select().from(clubs).where(eq(clubs.id,club)).for("update");
      if(c?.admission!=="approved") throw new DomainError("CLUB","El club debe estar admitido.");
      const members=await tx.select().from(clubMembers).where(and(eq(clubMembers.clubId,club),isNull(clubMembers.leftAt))).for("update");
      if(!members.some(m=>m.playerId===actorPlayer&&m.role==="captain"))throw new DomainError("ROLE","Solo una capitanía activa del club puede abrir plantilla.");
      if(members.some(m=>m.gameId===game))throw new DomainError("SQUAD","El club ya tiene plantilla en ese juego.");
      const [g]=await tx.select().from(games).where(and(eq(games.id,game),eq(games.visible,true)));
      const [p]=await tx.select().from(players).where(eq(players.id,captain));
      if(!g||!p?.userId||!members.some(m=>m.playerId===captain)) throw new DomainError("CAPTAIN","Elige un circuito disponible y un miembro activo con cuenta.");
      await attachMember(tx,club,game,captain,"captain");
      await tx.insert(auditLog).values({actorId:actor.id,action:"squad_created",entity:"club",entityId:club,data:{game,captain}});
    });
  }catch(e){if(e instanceof DomainError)back("/equipo","error",e.message);throw e;}
  back("/equipo","ok","Plantilla creada. La capitanía asignada ya puede invitar desde Mi equipo.");
}

export async function SquadBuilder({club}:{club:number}){
  const db=getDb();
  const [circuits,members]=await Promise.all([db.select().from(games).where(eq(games.visible,true)).orderBy(games.sort),
    db.select({game:clubMembers.gameId,id:players.id,nick:players.nick,user:players.userId}).from(clubMembers).innerJoin(players,eq(players.id,clubMembers.playerId)).where(and(eq(clubMembers.clubId,club),isNull(clubMembers.leftAt))).orderBy(players.nick)]);
  const available=circuits.filter(g=>!members.some(m=>m.game===g.id));
  const candidates=[...new Map(members.filter(m=>m.user).map(m=>[m.id,m])).values()];
  return <details className="op-card"><summary>Crear plantilla</summary>
    {available.length?<form action={createSquad} className="op-form"><input type="hidden" name="club" value={club}/>
      <label>Nuevo circuito<select required name="game">{available.map(g=><option key={g.id} value={g.id}>{g.name}</option>)}</select></label>
      <label>Capitanía de la nueva plantilla<select required name="captain" defaultValue=""><option disabled value="">Elige un miembro del club</option>{candidates.map(m=><option key={m.id} value={m.id}>{m.nick}</option>)}</select></label>
      <p className="full">La persona elegida gestionará las invitaciones de este juego desde su cuenta.</p>
      <button className="cta">Crear plantilla</button></form>:<p>El club ya tiene plantilla en todos los circuitos disponibles.</p>}
    <p>Plantillas del club · {circuits.filter(g=>members.some(m=>m.game===g.id)).map(g=>g.name).join(" · ")}</p>
  </details>;
}
