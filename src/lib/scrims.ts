import {randomUUID} from "node:crypto";
import {and,asc,eq,gt,inArray,isNull,lte,sql} from "drizzle-orm";
import type {DB} from "@/db";
import {clubs,games,players,clubMembers as members,scrimSeats as seats,notifications} from "@/db/schema";
import type {MemberDB} from "./membership";

const supported=["valorant","league-of-legends","counter-strike-2"];
export function scrimRosters(db:MemberDB) {
  return db.select({id:players.id,nick:players.nick,game:games.id,name:games.name,club:clubs.id,clubName:clubs.name,role:members.role})
    .from(members).innerJoin(players,eq(players.id,members.playerId)).innerJoin(games,eq(games.id,members.gameId))
    .innerJoin(clubs,eq(clubs.id,members.clubId)).where(and(isNull(members.leftAt),eq(clubs.admission,"approved"),eq(games.visible,true),inArray(games.slug,supported))).orderBy(asc(players.nick));
}
export type ScrimInput={action:string;game?:number;mode?:string;ids?:number[];token?:string;lobby?:string};
export async function manageScrim(db:DB,player:number,input:ScrimInput) {
  return db.transaction(async tx=>{
    // Serialize queue changes, including two simultaneous tenth arrivals or withdrawals.
    await tx.execute(sql`lock table scrim_seats in share row exclusive mode`);
    const now=new Date();
    await tx.delete(seats).where(lte(seats.expiresAt,now));
    const [mine]=await tx.select().from(seats).where(eq(seats.player,player));
    if(input.action!=="join"){
      if(!mine || input.token!==(mine.room??mine.ticket))return "La búsqueda ya ha cambiado.";
      if(input.action==="leave" && !mine.room){await tx.delete(seats).where(eq(seats.ticket,mine.ticket));return "Búsqueda cancelada.";}
      if(!mine.room || mine.leader!==player)return "Solo puede hacerlo un responsable de la sala.";
      if(input.action==="close"){await tx.delete(seats).where(eq(seats.room,mine.room));return "Entrenamiento cerrado.";}
      if(input.action==="lobby" && input.lobby && /^[\p{L}\d .:_-]{1,80}$/u.test(input.lobby)){
        await tx.update(seats).set({lobby:input.lobby}).where(eq(seats.room,mine.room));return "Acceso a la partida actualizado.";
      }
      return "Comprueba el código o la dirección del servidor.";
    }
    if(mine)return "Ya tienes una plaza ocupada.";
    const roster=await scrimRosters(tx);
    const own=roster.find(p=>p.id===player && p.game===input.game);
    if(!own)return "Necesitas una plantilla activa para este juego.";
    const ids=input.mode==="solo"?[player]:input.ids??[];
    if(input.mode!=="solo" && (input.mode!=="team" || own.role!=="captain" || ids.length!==5 || new Set(ids).size!==5 || !ids.includes(player)))return "La capitanía debe elegir cinco titulares, incluyéndose.";
    if(!ids.every(id=>roster.some(p=>p.id===id && p.club===own.club && p.game===own.game)))return "Revisa la plantilla seleccionada.";
    if((await tx.select().from(seats).where(inArray(seats.player,ids))).length)return "Uno de los titulares ya tiene una plaza ocupada.";
    const ticket=randomUUID(),mode=input.mode!;
    await tx.insert(seats).values(ids.map(id=>({player:id,game:own.game,club:own.club,leader:player,mode,ticket,expiresAt:new Date(+now+30*60000)})));
    const waiting=await tx.select().from(seats).where(and(eq(seats.game,own.game),eq(seats.mode,mode),isNull(seats.room))).orderBy(asc(seats.joinedAt),asc(seats.player));
    const invalid=new Set(waiting.filter(s=>!roster.some(p=>p.id===s.player && p.game===s.game && p.club===s.club && (s.mode!=="team" || s.player!==s.leader || p.role==="captain"))).map(s=>s.ticket));
    if(invalid.size)await tx.delete(seats).where(inArray(seats.ticket,[...invalid]));
    const pool=waiting.filter(s=>!invalid.has(s.ticket));
    const rival=pool.find(s=>s.club!==own.club && s.ticket!==ticket);
    const chosen=mode==="solo"?pool.slice(0,10):pool.filter(s=>s.ticket===ticket||s.ticket===rival?.ticket);
    if(chosen.length!==10)return "Estás en la cola.";
    const room=randomUUID();
    for(const side of [1,2]){
      const team=chosen.filter((s,i)=>mode==="solo"?i%2===side-1:(s.ticket===ticket)===(side===1));
      await tx.update(seats).set({room,side,leader:team[0].leader,expiresAt:new Date(+now+4*3600000)}).where(inArray(seats.player,team.map(s=>s.player)));
    }
    await tx.insert(notifications).values(chosen.map(s=>({playerId:s.player,kind:"scrim_found",title:"Scrim encontrado",body:own.name+" · Abre Matchmaking para reunirte con el rival.",dedupeKey:"scrim:"+room+":"+s.player})));
    return "¡Partida encontrada!";
  });
}
export async function scrimState(db:DB,id:number){
  const active=gt(seats.expiresAt,new Date());
  const [mine]=await db.select().from(seats).where(and(eq(seats.player,id),active));
  const group=mine?await db.select({id:players.id,nick:players.nick,side:seats.side,club:clubs.name,slug:clubs.slug,tag:clubs.tag,leader:seats.leader}).from(seats)
    .innerJoin(players,eq(players.id,seats.player)).innerJoin(clubs,eq(clubs.id,seats.club))
    .where(and(active,mine.room?eq(seats.room,mine.room):eq(seats.ticket,mine.ticket))).orderBy(asc(seats.side),asc(players.nick)):[];
  const counts=await db.select({game:seats.game,mode:seats.mode,n:sql<number>`count(*)::int`}).from(seats).where(and(active,isNull(seats.room))).groupBy(seats.game,seats.mode);
  return {mine,group,counts};
}
