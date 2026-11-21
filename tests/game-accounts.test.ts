import {afterEach,expect,it,vi} from "vitest";
import {authorization,verifiedIdentity,fetchPersonalStats} from "@/lib/game-accounts";
afterEach(()=>{vi.unstubAllGlobals();vi.unstubAllEnvs()});
it("comprueba en Steam el retorno firmado y evita usar una identidad de otro retorno",async()=>{
 const origin="http://localhost:3001",state="prueba",url=new URL(authorization("steam",origin,state)),id="76561198000000001",q=url.searchParams;
 q.set("openid.mode","id_res");q.set("openid.identity","https://steamcommunity.com/openid/id/"+id);q.set("openid.claimed_id",q.get("openid.identity")!);q.set("openid.op_endpoint",url.origin+url.pathname);
 q.set("openid.signed","op_endpoint,return_to,response_nonce,claimed_id,identity,assoc_handle");
 const fetcher=vi.fn(async()=>new Response("is_valid:true\n"));vi.stubGlobal("fetch",fetcher);
 expect((await verifiedIdentity("steam",origin,q,state)).subject).toBe(id);
 await expect(verifiedIdentity("steam",origin,q,"otro")).rejects.toThrow();expect(fetcher).toHaveBeenCalledTimes(1);
});
it("importa el rendimiento del jugador vinculado y elige la partida más reciente de Riot",async()=>{
 vi.stubEnv("RIOT_API_KEY","test");const fetcher=vi.fn().mockResolvedValueOnce(Response.json({history:[{matchId:"anterior",gameStartTimeMillis:1},{matchId:"reciente",gameStartTimeMillis:2}]})).mockResolvedValueOnce(Response.json({players:[{puuid:"rival",stats:{kills:2,deaths:15,assists:1}},{puuid:"propio",stats:{kills:15,deaths:2,assists:7}}]}));vi.stubGlobal("fetch",fetcher);
 const data=await fetchPersonalStats("riot","propio");expect(fetcher.mock.calls[1][0]).toMatch(/matches\/reciente$/);expect(data.map(s=>s.value)).toEqual([15,2,7]);
});
