import { revalidatePath } from "next/cache";
import { requirePermission } from "@/lib/guard";
import { changePilot, events } from "@/lib/akros-pilot";
import { AkrosRoom } from "@/components/akros-room";
async function simulate(f:FormData){
  "use server";
  await requirePermission("matches.result");
  const action=events.find(v=>v===f.get("event"));
  if(action) changePilot(action);
  revalidatePath("/admin/servidores/akros");
  revalidatePath("/demo/akros");
}
export default async function Page(){
  await requirePermission("matches.result");
  const labels=["Desconectar a Faro","Simular caída de Akros","Avanzar a 15 minutos","Reconectar a Faro","Restablecer Akros","Reiniciar ensayo"];
  return <><AkrosRoom admin/><form action={simulate} className="rounded-xl border border-line p-4"><h2 className="mb-3 text-xl font-bold">Controles del ensayo</h2><div className="flex flex-wrap gap-2">{events.map((e,i)=><button key={e} name="event" value={e} className="rounded-lg border border-line bg-surface px-4 py-2 hover:text-brand">{labels[i]}</button>)}</div></form></>
}
