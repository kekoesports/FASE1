import "server-only";
import { existsSync, readFileSync, writeFileSync, renameSync } from "node:fs";
import { join } from "node:path";
import { notFound } from "next/navigation";
import { isCreatorDemo } from "./creator-demo";

export const events = ["disconnect", "outage", "deadline", "reconnect", "restore", "reset"] as const;
type Event = typeof events[number];
type Incident = { reason: string; at: string; count: string };
type Pilot = { connected: boolean; provider: boolean; expired: boolean; incidents: Incident[] };
const initial = (): Pilot => ({connected:true, provider:true, expired:false, incidents:[]});
const file = join(process.cwd(), ".data", "akros-pilot.json");
export function readPilot(): Pilot {
  if (process.env.FASE1_AKROS_PILOT !== "1" || !isCreatorDemo()) notFound();
  return existsSync(file) ? JSON.parse(readFileSync(file,"utf8")) : initial();
}
// Synchronous transitions are serialized inside the single local demo process.
export function changePilot(event: Event) {
  let state = readPilot();
  function alert(reason: string) {
    state.incidents.unshift({reason, at:new Date().toISOString(), count:state.provider ? (state.connected ? "10/10" : "9/10") : "Sin señal fiable"});
  }
  switch (event) {
    case "reset": state = initial(); break;
    case "disconnect":
      if (!state.connected || !state.provider) return;
      state.connected = false; alert("Brisa_Faro ha perdido la conexión"); break;
    case "outage":
      if (!state.provider) return;
      state.provider = false; alert("Akros ha dejado de responder"); break;
    case "deadline":
      if (state.expired) return;
      state.expired = true;
      if (!state.connected || !state.provider) alert("Plazo de 15 minutos cumplido · revisión arbitral");
      break;
    case "reconnect":
      if (state.connected || !state.provider) return;
      state.connected = true; alert("Brisa_Faro ha recuperado la conexión"); break;
    case "restore":
      if (state.provider) return;
      state.provider = true; alert("Señal de Akros recuperada · presencia reevaluada"); break;
  }
  // Creator demo initialization already creates .data before opening its database.
  writeFileSync(file+".tmp",JSON.stringify(state)); renameSync(file+".tmp",file);
}

