import { createServer } from "node:https";
import { request } from "node:http";
import { readFileSync } from "node:fs";
// Certificado exclusivamente de ensayo. La clave se queda en la carpeta ignorada .data.
const target = new URL(process.env.E2E_BASE_URL ?? "http://127.0.0.1:3411");
const secure = new URL(process.env.QA_MOBILE_URL ?? "https://127.0.0.1:3412");
if(target.protocol!=="http:"||secure.protocol!=="https:"||![target,secure].every(u=>u.hostname==="127.0.0.1"&&u.port))throw Error("Ambos destinos deben ser de loopback con puerto explícito.");
createServer({key:readFileSync(".data/qa.key"),cert:readFileSync(".data/qa.crt")},(req,res)=>{
 const upstream=request({hostname:target.hostname,port:target.port,path:req.url,method:req.method,headers:{...req.headers,"x-forwarded-host":req.headers.host,"x-forwarded-proto":"https"}},r=>{
   const headers={...r.headers};
   if(headers.location){
     const next=new URL(headers.location,secure);
     if(["127.0.0.1","localhost"].includes(next.hostname)&&next.port===target.port){
       headers.location=secure.origin+next.pathname+next.search+next.hash;
     }
   }
   res.writeHead(r.statusCode??502,headers);
   r.pipe(res);
 });
 upstream.on("error",()=>{res.writeHead(502);res.end();});
 req.pipe(upstream);
}).listen(Number(secure.port),secure.hostname);
