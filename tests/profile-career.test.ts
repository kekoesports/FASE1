import { describe, it, expect } from "vitest";
import { careerAwards } from "@/lib/profile-awards";
import { signatureText } from "@/lib/signature-text";

describe("Hitos oficiales de FASE1",()=>{
  it.each([5,50,100])("desbloquea el hito de %i partidos solo al llegar",target=>{
    const get=(played:number)=>careerAwards({played,events:1,games:1,anniversary:false}).find(a=>a.id==="series-"+target);
    expect(get(target-1)?.unlocked).toBe(false);
    expect(get(target)?.unlocked).toBe(true);
  });
  it("distingue jugar dos circuitos de jugar tres",()=>{
    const get=(games:number)=>careerAwards({played:10,events:4,games,anniversary:false}).filter(a=>a.track==="juegos"&&a.unlocked);
    expect(get(2)).toHaveLength(1);
    expect(get(3)).toHaveLength(2);
  });
});
describe("Firmas en texto plano",()=>{
  it.each(["¡Gran disputa, nos vemos en la final!", "Tu control del mapa fue espectacular."])("admite %s",message=>expect(signatureText(message)).toBe(message));
  it.each(["x".repeat(161),"hi","https://falso.es/test","foto.png","![foto](ejemplo)","<img>","Qué cabrón","p.u.t.a","eres 1d10t4","p u t a","gILIPOLLAS","🖼️"])("rechaza %s",message=>expect(signatureText(message)).toBeNull());
});
