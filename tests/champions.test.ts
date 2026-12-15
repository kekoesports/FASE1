import {expect,it} from "vitest";
import {championsDraw} from "../src/lib/champions";
it.each([16,40])("con %i clubes conserva la previa, cuatro rivales por club, un rival de cada bombo y una serie por semana",(size)=>{
 const seeds=Array.from({length:size},(_,i)=>i+1);
 for(const edition of [1,7,52]){
  const draw=championsDraw(seeds,edition);
  expect(draw).toEqual(championsDraw(seeds,edition));
  expect(draw).toHaveLength(size===40?103:43);
  for(const id of seeds){
   const played=draw.filter(m=>m[3]===id||m[4]===id);
   const rivals=played.map(m=>m[3]===id?m[4]!:m[3]!);
   expect(new Set(played.map(m=>m[0])).size).toBe(4);
   expect(rivals).toHaveLength(4);
   expect(rivals).not.toContain(id);
   expect(new Set(rivals.map(x=>Math.floor((x-1)/(size/4)))).size).toBe(4);
  }
 }
});