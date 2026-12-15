import { and, eq, like, ne } from "drizzle-orm";
import { getDb } from "@/db";
import { matches, players, serverRooms, tickets, ticketPosts, tournaments } from "@/db/schema";
import { isCreatorDemo } from "./creator-demo";
import { applyOfficialResult } from "./competition";

export const isAkrosEdition=(slug:string)=>["scrim-akros-brisa-korvax","scrim-akros-brisa-korvax-regreso"].includes(slug);
export async function simulateAkros(id: number, event: string, actor: number, expectedVersion?:number) {
  if (!isCreatorDemo()) throw Error("Solo disponible en el piloto local.");
  await getDb().transaction(async tx => {
    const [m] = await tx.select().from(matches).where(eq(matches.id,id)).for("update");
    if (!m || !["live","review"].includes(m.status) || m.winnerRegId) return;
    const [edition] = await tx.select().from(tournaments).where(eq(tournaments.id,m.tournamentId));
    const [r] = await tx.select().from(serverRooms).where(eq(serverRooms.matchId,id)).for("update");
    if (!isAkrosEdition(edition.slug) || !r?.demo) return;
    const all = [...r.teamA,...r.teamB];
    if (r.teamA.length !== 5 || r.teamB.length !== 5 || new Set(all).size !== 10) throw Error("Quintetos incompletos.");
    const individualPause=["akros_player_offline","akros_extended"].includes(r.state);
    if (individualPause && ["expire","extend","forfeit"].includes(event)) {
      if (m.status!=="review" || m.version!==expectedVersion || r.online.length!==9 ||
        !all.slice(0,9).every(steam=>r.online.includes(steam)) || r.online.includes(r.teamB[4])) return;
      const now=new Date();
      const timedOut=+now>=+r.deadline;
      if ((event==="expire" && timedOut) || (event!=="expire" && !timedOut)) return;
      const [ticket]=await tx.select().from(tickets).where(and(eq(tickets.matchId,id),like(tickets.requestKey,"akros-"+id+"-%"),ne(tickets.status,"closed")));
      if (!ticket) return;
      let note="Reloj de ensayo avanzado al vencimiento. Pendiente de arbitraje.";
      if (event==="forfeit") {
        note="Incomparecencia de KORVAX tras vencer la pausa. Akros operativo: cinco titulares de Brisa y cuatro de KORVAX verificados.";
        await applyOfficialResult(tx,{matchId:id,scoreA:Math.floor(m.bestOf/2)+1,scoreB:0,actorId:actor,reason:note});
        await tx.update(serverRooms).set({state:"forfeit_b"}).where(eq(serverRooms.matchId,id));
      } else {
        if (event==="extend") note="Organización amplía la pausa cinco minutos. Acta sin ganador.";
        await tx.update(serverRooms).set({deadline:event==="extend"?new Date(+now+300000):now,state:event==="extend"?"akros_extended":r.state}).where(eq(serverRooms.matchId,id));
        await tx.update(matches).set({version:m.version+1}).where(eq(matches.id,id));
      }
      await tx.update(tickets).set({updatedAt:now,...(event==="forfeit"?{status:"closed"}:{})}).where(eq(tickets.id,ticket.id));
      await tx.insert(ticketPosts).values({ticketId:ticket.id,author:actor,writer:"staff",body:note});
      return;
    }
    const down = event==="outage" && r.state==="ready" && m.status==="live";
    const nine = event==="restore" && r.state==="akros_down";
    const dropout = event==="disconnect" && r.state==="ready" && m.status==="live";
    const ten = (event==="tenth" && r.state==="akros_wait") || (event==="rejoin" && individualPause);
    if (!down && !nine && !ten && !dropout) return;
    const now = new Date();
    const online = down ? [] : nine || dropout ? all.slice(0,9) : all;
    await tx.update(serverRooms).set({state:down?"akros_down":dropout?"akros_player_offline":nine?"akros_wait":"ready",online,observed:now,...(dropout?{deadline:new Date(+now+900000)}:{})}).where(eq(serverRooms.matchId,id));
    await tx.update(matches).set({status:ten?"live":"review",version:m.version+1}).where(eq(matches.id,id));
    const key = "akros-"+id+"-";
    if (down || dropout) {
      let subject="Caída simulada de Akros · Brisa–KORVAX";
      let body="Señal del proveedor perdida. Partido en revisión. Incomparecencia suspendida.";
      if (dropout) {
        const playerId=Number(BigInt(r.teamB[4])-76561198000000000n);
        const [player]=await tx.select({nick:players.nick}).from(players).where(eq(players.id,playerId));
        subject=`Desconexión de ${player.nick} · KORVAX`;
        body="Akros operativo · 9/10 verificados. Pausa técnica hasta que vuelva el titular. Sin incomparecencia.";
      }
      const [ticket] = await tx.insert(tickets).values({matchId:id,regA:m.regAId,regB:m.regBId,subject,category:"partido",urgent:true,requestKey:key+m.version}).returning();
      await tx.insert(ticketPosts).values({ticketId:ticket.id,author:actor,writer:"staff",body});
    } else {
      const [ticket] = await tx.select().from(tickets).where(and(eq(tickets.matchId,id),like(tickets.requestKey,key+"%"),ne(tickets.status,"closed")));
      if (ticket) {
        await tx.insert(ticketPosts).values({ticketId:ticket.id,author:actor,writer:"staff",body:ten?"Diez titulares verificados. Partido reanudado sin adjudicar resultado.":"Señal recuperada. Nueve titulares verificados. Se mantiene la pausa."});
        await tx.update(tickets).set({updatedAt:now,...(ten?{status:"closed"}:{})}).where(eq(tickets.id,ticket.id));
      }
    }
  });
}
