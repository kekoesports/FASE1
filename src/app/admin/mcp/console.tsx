"use client";
import { useState } from "react";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";
import type { BlockedMatch } from "@/lib/match-blockers";

export function ArbitrationConsole(){
  const [query,setQuery]=useState("¿Qué partidos están bloqueados, por qué y qué evidencia tengo que revisar?");
  const [rows,setRows]=useState<BlockedMatch[]|null>(null),[error,setError]=useState(""),[busy,setBusy]=useState(false);
  async function ask(e:React.FormEvent){
    e.preventDefault();setError("");setRows(null);
    if(!/bloque|reten|arbitraj|reclamaci|incidenc|evidencia|atasca|imped/i.test(query)){
      setError("Puedes consultar bloqueos de partidos, sus motivos y las pruebas disponibles.");return;
    }
    setBusy(true);
    const client=new Client({name:"fase1-panel",version:"1.0.0"});
    try{
      await client.connect(new StreamableHTTPClientTransport(new URL("/api/mcp",location.origin)));
      const result=await client.callTool({name:"consultar_partidos_bloqueados",arguments:{}});
      const data=result.structuredContent as {partidos?:BlockedMatch[]}|undefined;
      if(result.isError || !Array.isArray(data?.partidos))throw Error();
      setRows(data.partidos);
    }catch{setError("No se pudo consultar arbitraje. Comprueba la sesión de ADMIN y vuelve a intentarlo.");}
    finally{await client.close();setBusy(false);}
  }
  return <><form className="op-form" onSubmit={ask}><label className="full">Pregunta sobre bloqueos<textarea value={query} onChange={e=>setQuery(e.target.value)} required maxLength={400}/></label><button className="cta" disabled={busy}>{busy?"Consultando…":"Consultar partidos"}</button></form>
    <div role="status">{error || (rows && (rows.length===0?"No hay partidos bloqueados en este momento.":rows.length===1?"1 encuentro pendiente de intervención":rows.length+" encuentros pendientes de intervención"))}</div>
    {rows?.map(p=><article className="crm-sheet" key={p.id}><p className="overline">{p.torneo}</p><h2>{p.encuentro}</h2><ul>{p.motivos.map((m,i)=><li key={i}>{m}</li>)}</ul><h3>Qué revisar</h3><ul>{p.evidencia.map((v,i)=><li key={i}>{v}</li>)}</ul>{p.capturas.length?<ul>{p.capturas.map(c=><li key={c.href}>Captura · <a className="link" href={c.href}>{c.caption}</a></li>)}</ul>:<p>Sin capturas adjuntas</p>}<a className="link" href={p.acta}>Abrir acta del partido ↗</a></article>)}</>;
}
