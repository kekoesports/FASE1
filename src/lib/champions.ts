import {championsLayout} from "./champions-format";
import {createHash} from "node:crypto";
import type {matches} from "@/db/schema";

type Match = typeof matches.$inferSelect;
export type Fixture = [number, number, string, number|null, number|null];
export function championsDraw(seeds:number[], edition:number):Fixture[] {
  const {pot, stages, direct}=championsLayout(seeds.length);
  if(new Set(seeds).size!==seeds.length) throw new Error("El sorteo requiere clubes distintos.");
  // Order the four teams within each pot reproducibly for this edition.
  const key=(reg:number)=>createHash("sha256").update(edition+":"+reg).digest("hex");
  const pots=Array.from({length:4},(_,i)=>seeds.slice(pot*i,pot*i+pot).sort((a,b)=>key(a).localeCompare(key(b))));
  const rows:Fixture[]=[];
  const pair=(round:number,a:number,b:number)=>rows.push([round,rows.length%(seeds.length/2),"league",a,b]);
  for(const p of pots) for(let i=0;i<pot;i+=2) pair(1,p[i],p[i+1]);
  const pairings=[[[0,1],[2,3]],[[0,2],[1,3]],[[0,3],[1,2]]];
  pairings.forEach((pairs,j)=>pairs.forEach(([a,b])=>pots[a].forEach((club,i)=>pair(j+2,club,pots[b][(i+j)%pot]))));
  stages.forEach((stage,index)=>{
    const count=direct / 2 ** Math.max(0,index-1);
    for(let i=0;i<count;i++) rows.push([5+index,i,stage,null,null]);
  });
  return rows;
}
export function championsTable(matches:Match[],seeds:number[]){
  const table=new Map(seeds.map((reg,i)=>[reg,{reg,seed:i+1,wins:0,losses:0,diff:0,strength:0,opponents:[] as number[]}]));
  for(const m of matches.filter(m=>m.stage==="league" && m.officialAt)){
    const a=table.get(m.regAId!),b=table.get(m.regBId!);
    if(!a||!b)continue;
    const diff=(m.roundsA??0)-(m.roundsB??0);
    a.diff+=diff;b.diff-=diff;a.opponents.push(b.reg);b.opponents.push(a.reg);
    if(m.winnerRegId===a.reg){a.wins++;b.losses++;}else{b.wins++;a.losses++;}
  }
  for(const team of table.values())team.strength=team.opponents.reduce((sum,reg)=>sum+table.get(reg)!.wins,0);
  return [...table.values()].sort((a,b)=>b.wins-a.wins||b.strength-a.strength||b.diff-a.diff||a.seed-b.seed);
}
export function orderedSeeds(regs:{id:number;seed:number|null}[]){
  return [...regs].sort((a,b)=>(a.seed??Infinity)-(b.seed??Infinity)||a.id-b.id).map(r=>r.id);
}
