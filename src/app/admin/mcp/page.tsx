import { redirect } from "next/navigation";
import { currentUser } from "@/lib/auth";
import { ArbitrationConsole } from "./console";
export default async function ArbitrationPage(){
  if((await currentUser())?.role!=="admin") redirect("/cuenta");
  return <><header className="crm-match"><p className="overline">FASE1 · Organización</p><h1>Consulta de arbitraje</h1><p>Consulta los cruces que necesitan intervención y abre su acta para revisar las pruebas.</p></header><ArbitrationConsole/></>;
}
