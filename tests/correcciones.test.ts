import {beforeAll,afterAll,it,expect,vi} from "vitest";
import {randomUUID} from "node:crypto";
import {and,eq,sql} from "drizzle-orm";
import {freshDb} from "./helpers";
import type {DB} from "@/db";
import * as s from "@/db/schema";
import {registerClub,freezeRosters,checkIn,generateBracket,reportResult} from "@/lib/competition";
import {createOpen} from "@/lib/pilot";
import {requestReset,changePassword,deliverReset,assistReset} from "@/lib/recovery";
import {deliver} from "@/lib/notifications";
import {escalatePendingResults} from "@/lib/jobs";
import {renderRosterRule} from "@/lib/roster-policy";
let db:DB, game:number, admin:number, staff:number;
beforeAll(async()=>{
 db=await freshDb();[game]= (await db.select().from(s.games).where(eq(s.games.slug,"valorant"))).map(r=>r.id);
 const users=await db.select().from(s.users);admin=users.find(u=>u.role==="admin")!.id;staff=users.find(u=>u.role==="staff")!.id;
});
afterAll(async()=>{await db?.$client.end()});
async function fixture(count=3){
 const name="Prueba "+randomUUID().slice(0,8);
 const t=await createOpen(db,admin,{gameId:game,seasonName:name,seasonId:0,name,regulation:"Bases particulares de prueba.",bestOf:3,timezone:"Europe/Madrid",slots:8,registrationClosesAt:new Date(Date.now()+3600000),checkinClosesAt:new Date(Date.now()+7200000),startsAt:new Date(Date.now()+86400000)});
 const rows=await db.select({id:s.clubs.id}).from(s.clubs).where(eq(s.clubs.admission,"approved")).limit(count);
 const regs=[];for(const c of rows)regs.push(await registerClub(db,{clubId:c.id,tournamentId:t.id}));
 await freezeRosters(db,t.id);for(const r of regs.slice(0,2))await checkIn(db,{registrationId:r.id});return {t,regs};
}
it("La publicación ordinaria respeta el plazo y el cierre excepcional registra exactamente a los afectados",async()=>{
 const {t,regs}=await fixture();
 await expect(generateBracket(db,t.id)).rejects.toMatchObject({code:"CHECKIN_OPEN"});
 await expect(generateBracket(db,t.id,{early:{actorId:admin,reason:" "}})).rejects.toMatchObject({code:"REASON"});
 await expect(generateBracket(db,t.id,{early:{actorId:staff,reason:"Ensayo"}})).rejects.toMatchObject({code:"FORBIDDEN"});
 await generateBracket(db,t.id,{early:{actorId:admin,reason:"Acuerdo de capitanías comprobado."}});
 await expect(generateBracket(db,t.id,{early:{actorId:admin,reason:"Reintento"}})).rejects.toMatchObject({code:"PHASE"});
 const [r]=await db.select().from(s.registrations).where(eq(s.registrations.id,regs[2].id));expect(r.status).toBe("early_closed");
 const [log]=await db.select().from(s.auditLog).where(and(eq(s.auditLog.entityId,t.id),eq(s.auditLog.action,"checkin_closed_early")));expect(log.data).toMatchObject({affected:[r.clubId]});
 const [event]=await db.select().from(s.outbox).where(sql`${s.outbox.dedupeKey} like ${"cierre:"+t.id+":%"}`);
 expect(event).toBeDefined();await deliver(db,event);await deliver(db,event);
 expect(await db.select().from(s.notifications).where(eq(s.notifications.dedupeKey,event.dedupeKey))).toHaveLength(1);
});
it("El cierre y un check-in simultáneo concuerdan con el registro publicado",async()=>{
 const {t,regs}=await fixture();const [join,close]=await Promise.allSettled([checkIn(db,{registrationId:regs[2].id}),generateBracket(db,t.id,{early:{actorId:admin,reason:"Excepción de prueba"}})]);
 expect(close.status).toBe("fulfilled");const [r]=await db.select().from(s.registrations).where(eq(s.registrations.id,regs[2].id));
 expect(r.status).toBe(join.status==="fulfilled"?"checked_in":"early_closed");
 const [log]=await db.select().from(s.auditLog).where(and(eq(s.auditLog.entityId,t.id),eq(s.auditLog.action,"checkin_closed_early")));expect((log.data as {affected:number[]}).affected.includes(r.clubId)).toBe(join.status==="rejected");
});
it("Un acta ajena se rechaza y una propuesta vencida crea un expediente sin otorgar resultado",async()=>{
 const {t,regs}=await fixture();await generateBracket(db,t.id,{at:new Date(+t.checkinClosesAt+1)});
 const [m]=await db.select().from(s.matches).where(eq(s.matches.tournamentId,t.id));await db.update(s.matches).set({status:"live"}).where(eq(s.matches.id,m.id));
 await expect(reportResult(db,{matchId:m.id,clubId:regs[2].clubId,scoreA:2,scoreB:1})).rejects.toThrow();
 await reportResult(db,{matchId:m.id,clubId:regs[0].clubId,scoreA:2,scoreB:1});
 await escalatePendingResults(db,new Date(Date.now()+16*60000));await escalatePendingResults(db,new Date(Date.now()+16*60000));
 expect(await db.select().from(s.tickets).where(eq(s.tickets.matchId,m.id))).toHaveLength(1);
 const [live]=await db.select().from(s.matches).where(eq(s.matches.id,m.id));expect(live.winnerRegId).toBeNull();
});
it("La edición mantiene sus límites y las bases generales conservan su ámbito",async()=>{
 const [g]=await db.select().from(s.games).where(eq(s.games.id,game));await db.update(s.games).set({benchLimit:3}).where(eq(s.games.id,game));
 try{const [base]=await db.select().from(s.rules).where(and(eq(s.rules.gameId,game),eq(s.rules.scope,"game"),eq(s.rules.status,"published")));
 const name="Convocatoria "+randomUUID().slice(0,6);const t=await createOpen(db,admin,{name,gameId:game,seasonName:name,seasonId:0,regulation:"Anexo específico de ensayo",slots:8,bestOf:3,timezone:"UTC",registrationClosesAt:new Date(Date.now()+3600000),checkinClosesAt:new Date(Date.now()+7200000),startsAt:new Date(Date.now()+86400000)});
 expect(t.benchLimit).toBe(3);const [edition]=await db.select().from(s.rules).where(eq(s.rules.id,t.rulesId!));expect(edition.scope).toBe("tournament");expect(renderRosterRule(base.sections[0].body,t.benchLimit)).toContain("5 y 8");
 const [club]=await db.insert(s.clubs).values({slug:randomUUID(),name:"Club de convocatoria",tag:"PLT",admission:"approved"}).returning();
 const roster=await db.insert(s.players).values(Array.from({length:9},()=>({nick:randomUUID()}))).returning();
 await db.insert(s.clubMembers).values(roster.map(p=>({playerId:p.id,gameId:game,clubId:club.id,role:"player" as const})));
 const entry={clubId:club.id,tournamentId:t.id,starterIds:roster.slice(0,5).map(p=>p.id)};
 await expect(registerClub(db,{...entry,benchIds:roster.slice(5).map(p=>p.id)})).rejects.toMatchObject({code:"BENCH"});
 expect((await registerClub(db,{...entry,benchIds:roster.slice(5,8).map(p=>p.id)})).benchIds).toHaveLength(3);
 }finally{await db.update(s.games).set({benchLimit:g.benchLimit}).where(eq(s.games.id,game));}
});
it("El correo de ensayo permite un canje, invalida sesiones y rechaza un token caducado",async()=>{
 vi.stubEnv("RESET_SECRET","secreto-aislado-para-la-prueba-"+randomUUID());vi.stubEnv("RESET_ORIGIN","http://127.0.0.1:3417");
 const mail=vi.spyOn(console,"info").mockImplementation(()=>{});
 try{const u=(await db.select().from(s.users).where(eq(s.users.role,"player")))[0];
 const issue=async()=>{await requestReset(db,u.email,"ip-qa");const [e]=await db.select().from(s.passwordResets).where(eq(s.passwordResets.userId,u.id)).orderBy(sql`expires_at desc`);await deliverReset(db,e.id);return {e,raw:new URL(String(mail.mock.calls.at(-1)!.at(-1))).searchParams.get("token")!}};
 await db.insert(s.sessions).values({id:randomUUID(),userId:u.id,expiresAt:new Date(Date.now()+86400000)});
 const {e,raw}=await issue();expect(e.digest).not.toBe(raw);expect(await changePassword(db,raw,"OtraClaveDeEnsayo!",new Date(+e.expiresAt+1))).toBe(false);
 expect(await changePassword(db,raw,"OtraClaveDeEnsayo!")).toBe(true);expect(await changePassword(db,raw,"OtraClaveDeEnsayo!")).toBe(false);
 expect(await db.select().from(s.sessions).where(eq(s.sessions.userId,u.id))).toHaveLength(0);
 for(let i=0;i<6;i++)await requestReset(db,u.email,"ip-qa");expect(await db.select().from(s.passwordResets).where(eq(s.passwordResets.userId,u.id))).toHaveLength(3);
 const [second]=await db.select().from(s.users).where(eq(s.users.id,admin));
 const many="ip-"+randomUUID();for(let i=0;i<20;i++)await requestReset(db,"desconocido-"+i+"@example.test",many);
 await requestReset(db,second.email,many);expect(await db.select().from(s.passwordResets).where(eq(s.passwordResets.userId,admin))).toHaveLength(0);
 await requestReset(db,second.email,"otra-"+randomUUID());expect(await db.select().from(s.passwordResets).where(eq(s.passwordResets.userId,admin))).toHaveLength(1);
 expect(await assistReset(db,u.id,9999999)).toBe(false);
 }finally{mail.mockRestore();vi.unstubAllEnvs();}
});
