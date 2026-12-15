import { and, eq, inArray, ne } from "drizzle-orm";
import { getDb } from "@/db";
import { matches, games, disputes, matchShots, resultProposals, serverRooms, clubs } from "@/db/schema";
import { matchesWithClubs } from "./queries";
import { confirmed, vetoOrder, validPrep } from "./room-prep";
import { hostEnabled } from "./cs2-config";

export async function matchBlockers(matchId?: number) {
  const db = getDb();
  const rows = await matchesWithClubs(and(ne(matches.status,"official"), matchId ? eq(matches.id, matchId) : undefined));
  const ids = rows.map(r=>r.m.id);
  if (!ids.length) return [];
  const [cases, shots, proposals, servers, circuits] = await Promise.all([
    db.select().from(disputes).where(and(inArray(disputes.matchId,ids),eq(disputes.status,"open"))).orderBy(disputes.id),
    db.select({match:matchShots.matchId,a:matchShots.regA,b:matchShots.regB,id:matchShots.id,caption:matchShots.caption}).from(matchShots).where(inArray(matchShots.matchId,ids)).orderBy(matchShots.id),
    db.select({match:resultProposals.matchId,a:resultProposals.scoreA,b:resultProposals.scoreB,club:clubs.name}).from(resultProposals).leftJoin(clubs,eq(clubs.id,resultProposals.submittedByClubId)).where(and(inArray(resultProposals.matchId,ids),eq(resultProposals.status,"pending"))),
    db.select({match:serverRooms.matchId,state:serverRooms.state}).from(serverRooms).where(inArray(serverRooms.matchId,ids)),
    db.select({id:games.id,slug:games.slug}).from(games),
  ]);
  const now = Date.now();
  return rows.flatMap(({m,t,a,b})=>{
    const reasons:string[]=[], evidence:string[]=[];
    const open=cases.filter(c=>c.matchId===m.id);
    if (open.length || m.status==="review") {
      reasons.push(...(open.length ? open.map(c=>"Reclamación abierta · "+c.reason) : ["Resultado en revisión arbitral."]));
      for (const c of open) evidence.push(...c.evidence.map(e=>"Referencia aportada · "+e));
      for (const p of proposals.filter(p=>p.match===m.id)) evidence.push("Marcador presentado · "+(p.club??"Proveedor")+" · "+p.a+"–"+p.b);
      evidence.push("Contrasta las versiones con las capturas de este cruce antes de firmar.");
    }
    if (m.heldForBroadcast) {
      reasons.push("Inicio retenido para retransmisión.");
      evidence.push("Comprueba la retención y el horario con realización antes de liberar el encuentro.");
    }
    const server = servers.find(s=>s.match===m.id);
    if (server?.state==="review") {
      reasons.push("El servidor requiere arbitraje.");
      evidence.push("Revisa la asistencia y el plazo de conexión en la sala del partido.");
    }
    if (m.status==="scheduled" && a && b && m.scheduledAt && +m.scheduledAt<=now && t.confirmFive) {
      if (!confirmed(m)) {
        reasons.push("La hora de inicio ha pasado y faltan alineaciones.");
        const prep=validPrep(m);
        for(const [club,reg] of [[a,m.regAId],[b,m.regBId]] as const)
          if(reg) evidence.push(club.name+" · "+(prep?.lineups?.[reg]?.length??0)+"/5 titulares confirmados.");
      }
      if(circuits.some(g=>g.id===t.gameId && g.slug==="counter-strike-2")) {
        if(!vetoOrder(m).length){reasons.push("Veto de mapas pendiente.");evidence.push("Revisa las elecciones y descartes de ambas capitanías.");}
        if((server && !["ready","review"].includes(server.state)) || (!server && hostEnabled())) {
          reasons.push("Pendiente de preparación del servidor.");evidence.push("Estado de la sala · "+(server?.state??"sin asignar")+".");
        }
      }
    }
    if (!reasons.length) return [];
    const captures=shots.filter(s=>s.match===m.id && s.a===m.regAId && s.b===m.regBId).map(s=>({caption:s.caption,href:"/api/capturas/"+s.id}));
    return [{id:m.id,torneo:t.name,encuentro:(a?.name??"Por determinar")+" vs "+(b?.name??"Por determinar"),motivos:reasons,evidencia:evidence,capturas:captures,acta:"/admin/partidos/"+m.id+"/acta"}];
  });
}
export type BlockedMatch = Awaited<ReturnType<typeof matchBlockers>>[number];

