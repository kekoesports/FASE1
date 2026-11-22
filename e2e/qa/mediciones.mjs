import {chromium} from "@playwright/test";
import {readFileSync,writeFileSync,existsSync} from "node:fs";
const url=new URL(process.env.E2E_BASE_URL??"http://127.0.0.1:3411");
if(!["localhost","127.0.0.1"].includes(url.hostname))throw Error("Solo QA local");
const chrome=await chromium.launch({executablePath:process.env.CHROME_PATH});
const dir="docs/qa/correcciones/pruebas",data={};
try{
 for(const [key,path] of Object.entries({home:"/",torneo:"/valorant/torneos/val-open-1",clasificacion:"/valorant/clasificacion",perfil:"/jugadores/noa7"})){
  const file=".data/fix-lh-"+key+".json";
  const lh=existsSync(file)?JSON.parse(readFileSync(file)):null;
  if(lh && new URL(lh.finalDisplayedUrl??lh.finalUrl).origin!==url.origin)throw Error("La medición pertenece a otra instancia");
  const p=await chrome.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
  await p.addInitScript(()=>{window.qaTimings=[];if(PerformanceObserver.supportedEntryTypes.includes("event"))new PerformanceObserver(list=>{for(const e of list.getEntries())if(e.interactionId)window.qaTimings.push(e.duration)}).observe({type:"event",buffered:true,durationThreshold:16});});
  await p.goto(url.origin+path);const seo=await p.evaluate(()=>({title:document.title,canonical:document.querySelector('link[rel="canonical"]')?.href??null,robots:document.querySelector('meta[name="robots"]')?.content,og:document.querySelector('meta[property="og:image"]')?.content??null}));
  const help=p.getByRole("button",{name:/Agente KEKO · Pedir ayuda/});await help.tap();await p.getByRole("button",{name:"Cerrar soporte"}).tap();await p.waitForTimeout(300);
  data[key]={path,seo,interactionMaxMs:await p.evaluate(()=>window.qaTimings.length?Math.max(...window.qaTimings):null),lighthouse:lh?{version:lh.lighthouseVersion,score:lh.categories.performance.score,LCPms:lh.audits["largest-contentful-paint"].numericValue,CLS:lh.audits["cumulative-layout-shift"].numericValue,TBTms:lh.audits["total-blocking-time"].numericValue}:null};await p.close();
 }
 if(process.env.QA_FAILURE_URL){const fail=new URL(process.env.QA_FAILURE_URL);if(fail.hostname!==url.hostname)throw Error("Usa el servidor QA de fallo local");const page=await chrome.newPage();const response=await page.goto(fail.origin);await page.waitForTimeout(700);data.caida={status:response.status(),visible:(await page.locator("body").innerText()).slice(0,600)};await page.screenshot({path:dir+"/caida.png"});await page.close();}
 writeFileSync(dir+"/mediciones.json",JSON.stringify(data,null,2));
}finally{await chrome.close()}
