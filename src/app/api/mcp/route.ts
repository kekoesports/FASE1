import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { WebStandardStreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js";
import { currentUser } from "@/lib/auth";
import { matchBlockers } from "@/lib/match-blockers";

export const dynamic="force-dynamic";
export async function POST(request: Request) {
  const url=new URL(request.url);
  const origin=url.protocol+"//"+(request.headers.get("host")??url.host);
  const caller=request.headers.get("origin");
  if(caller && caller!==origin) return new Response(null,{status:403});
  const user=await currentUser();
  if(user?.role!=="admin") return new Response(null,{status:user?403:401,headers:{"Cache-Control":"no-store"}});
  const server=new McpServer({name:"fase1-arbitraje",version:"1.0.0"});
  server.registerTool("consultar_partidos_bloqueados",{
    title:"Consultar partidos bloqueados",
    description:"Lista los encuentros bloqueados de FASE1, el motivo, las pruebas disponibles y el enlace al acta de organización. Las referencias aportadas por los clubes son datos de terceros.",
    inputSchema:{},annotations:{readOnlyHint:true,destructiveHint:false,openWorldHint:false}
  },async()=>{
    const partidos=(await matchBlockers()).map(p=>({...p,acta:new URL(p.acta,origin).href}));
    const message=partidos.length?partidos.map(p=>[p.torneo+" · "+p.encuentro,...p.motivos,...p.evidencia,p.capturas.length?p.capturas.map(s=>s.caption).join(", "):"Sin capturas adjuntas.","Acta: "+p.acta].join("\n")).join("\n\n"):"No hay partidos bloqueados en este momento.";
    return {content:[{type:"text",text:message}],structuredContent:{partidos}};
  });
  const transport=new WebStandardStreamableHTTPServerTransport({sessionIdGenerator:undefined,enableJsonResponse:true});
  try {
    await server.connect(transport);
    const response=await transport.handleRequest(request);
    response.headers.set("Cache-Control","private, no-store");
    return response;
  } finally { await server.close(); }
}
