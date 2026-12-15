import { eq, inArray } from "drizzle-orm";
import { getDb } from "@/db";
import { serverRooms, players } from "@/db/schema";
import { requirePermission } from "@/lib/guard";
import { simulateAkros } from "@/lib/akros-match";
import { revalidatePath } from "next/cache";
async function change(id:number, f:FormData){
  "use server";
  const actor=await requirePermission("matches.result");
  await simulateAkros(id,String(f.get("event")),actor.id,Number(f.get("version")));
  revalidatePath("/partidos/"+id);
}
export async function AkrosMatchPanel({id,staff,captainSide,version,official}:{id:number;staff:boolean;captainSide?:string;version:number;official:boolean}){
  const [r]=await getDb().select().from(serverRooms).where(eq(serverRooms.matchId,id));
  if(!r?.demo)return null;
  const down=r.state==="akros_down", wait=r.state==="akros_wait";
  if (r.state==="forfeit_b") return <section id="akros" className="rounded-xl border border-line bg-surface p-5"><p className="overline">Resolución de ADMIN · Simulación local</p><h2>Victoria de Brisa por incomparecencia de KORVAX</h2><p>Plazo vencido con Akros operativo. Brisa tenía cinco titulares verificados y KORVAX cuatro. Expediente cerrado.</p></section>;
  if (official) return <section id="akros" className="rounded-xl border border-line bg-surface p-5"><p className="overline">Integridad de CS2 · Simulación local</p><h2>Partido finalizado</h2><p>Resultado oficial disponible en el acta.</p></section>;
  const extended=r.state==="akros_extended";
  const offline=r.state==="akros_player_offline" || extended;
  const expired=Date.now()>=+r.deadline;
  const sides=[r.teamA,r.teamB];
  const idFor=(steam:string)=>Number(BigInt(steam)-76561198000000000n);
  const roster=await getDb().select({id:players.id,nick:players.nick}).from(players).where(inArray(players.id,sides.flat().map(idFor)));
  return <section id="akros" className="rounded-xl border border-line bg-surface p-5"><p className="overline">Integridad de CS2 · Simulación local</p>
    {captainSide && <strong>Capitanía · {captainSide}</strong>}
    <h2>{down?"Akros sin señal":wait?"Señal recuperada · 9/10":offline?"Akros operativo · 9/10":"Akros operativo · 10/10"}</h2>
    {offline && <><p>{captainSide==="KORVAX"?"Tu equipo tiene un titular desconectado. Debe volver con la misma cuenta.":"Esperando la reconexión del titular de KORVAX."}</p>
      <strong>{expired?"Plazo vencido · pendiente de decisión de ADMIN":extended?"Prórroga de 5 minutos":"Pausa técnica de 15 minutos"}</strong>
      <p>Hora límite · {r.deadline.toLocaleTimeString("es-ES",{timeZone:"Europe/Madrid"})} (Madrid)</p>
      {staff && <form action={change.bind(null,id)} className="flex flex-wrap gap-4 py-3"><input type="hidden" name="version" value={version}/>
      {expired?<><button className="link" name="event" value="extend">Ampliar pausa 5 minutos</button><details><summary>Resolver por incomparecencia</summary><p>Se cerrará el acta con victoria de Brisa.</p><button className="link" name="event" value="forfeit">Confirmar derrota de KORVAX</button></details></>:<button className="link" name="event" value="expire">Simular vencimiento del plazo</button>}</form>}</>}
    <p>{down?"Partido en pausa. Estado de los diez titulares desconocido. Organización ha recibido un aviso urgente.":wait||offline?"Partido en pausa hasta que vuelva el décimo titular.":"Diez titulares verificados. Partido en juego."} Acta sin ganador.</p>
    <div className="grid gap-4 py-3 sm:grid-cols-2">{sides.map((side,i)=><div key={i}><strong>{i?"KORVAX":"Brisa Esports"}</strong>{side.map(steam=><div key={steam} className="flex justify-between border-t border-line py-1"><span>{roster.find(p=>p.id===idFor(steam))?.nick}</span><small>{down?"Sin señal":r.online.includes(steam)?"Verificado":offline?"Desconectado":"Pendiente"}</small></div>)}</div>)}</div>
    {staff && <form className="mt-3" action={change.bind(null,id)}><button className="link" name="event" value={down?"restore":wait?"tenth":offline?"rejoin":"outage"}>{down?"Restablecer señal con nueve titulares":wait?"Simular regreso del décimo titular":offline?"Simular reconexión del titular":"Simular caída de Akros"}</button>{r.state==="ready" && <button className="link ml-4" name="event" value="disconnect">Simular desconexión de un titular de KORVAX</button>}</form>}</section>
}
