import { readPilot } from "@/lib/akros-pilot";
import { AkrosRefresh } from "./akros-refresh";
export function AkrosRoom({admin=false}:{admin?:boolean}){
  const s=readPilot();
  const blocked=!s.provider || !s.connected;
  const teams=[
    {name:"Brisa Esports", tag:"BR", players:["Brisa_Vela","Brisa_Cabo","Brisa_Duna","Brisa_Faro","Brisa_Proa"]},
    {name:"KORVAX", tag:"KVX", players:["KVX_Echo","KVX_Flux","KVX_Nova","KVX_Pulse","KVX_Rift"]}
  ];
  return <><AkrosRefresh/><header className="rounded-xl border border-line p-6 sm:p-9" style={{background:"linear-gradient(95deg,#10151bf5,#10151ba8),url(/mapas/mirage.webp) center/cover"}}>
    <p className="font-mono text-sm text-brand">CS2 · SIMULACIÓN LOCAL · MIRAGE</p>
    <h1 className="my-3 text-3xl font-bold sm:text-4xl">Brisa Esports <small>vs</small> KORVAX</h1>
    <p>{blocked?"Partido en revisión":"Quintetos listos"} · {s.provider?(s.connected?"10/10 verificados":"9/10 verificados"):"Verificación interrumpida"} · {s.expired?"Plazo de 15 minutos cumplido":"Ventana de entrada de 15 minutos"}</p>
    <p className="mt-2">Acta abierta · Sin ganador asignado</p></header>
    <div className="grid gap-4 sm:grid-cols-2">{teams.map((t,i)=><section key={t.tag} className="rounded-xl border border-line bg-surface p-4"><h2 className="mb-3 text-xl font-bold">{t.name}</h2><ul>{t.players.map((p,j)=>{
    const status=!s.provider?"Sin señal":!s.connected && p==="Brisa_Faro"?"Desconectado":"Verificado";
    return <li key={p} className="flex flex-wrap items-center gap-3 border-t border-line py-2"><img alt="" className="h-10 w-10 rounded-lg" src={`/avatares/pixel-${i*5+j}.webp`}/><strong>{p}</strong><span className="ml-auto text-sm" style={{color:status==="Verificado"?"#cafa68":"#ffd093"}}>{status}</span></li>})}</ul></section>)}</div>
    {blocked && <p className="rounded-lg border border-line bg-surface p-4">{!s.provider?"Se ha perdido la señal del proveedor. Se desconoce el estado de ambos quintetos.":"Brisa_Faro puede reconectar. La capitanía puede esperar la revisión."} Organización recibe el aviso. La incidencia bloquea la derrota automática.</p>}
    {admin && <section className="rounded-xl border border-line bg-surface p-5"><h2 className="text-xl font-bold">Avisos de arbitraje</h2>{s.incidents.length===0?<p>Sin incidencias.</p>:<ol>{s.incidents.map((a,i)=><li key={i} className="border-b border-line py-2"><strong>{a.reason}</strong><br/><small>{new Date(a.at).toLocaleTimeString("es-ES",{timeZone:"Europe/Madrid"})} · Madrid · {a.count} · Brisa–KORVAX</small></li>)}</ol>}</section>}</>
}
