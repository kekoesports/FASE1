import {createHash,createHmac,randomBytes} from "node:crypto";
import {and,eq,gt,isNull,sql} from "drizzle-orm";
import type {DB} from "@/db";
import {auditLog,clubMembers,outbox,passwordResets,players,resetLimits,sessions,tickets,users} from "@/db/schema";
import {hashPassword} from "./password";

type Tx=Parameters<Parameters<DB["transaction"]>[0]>[0];
const digest=(s:string)=>createHash("sha256").update(s).digest("hex");
function token(id:string){
  const key=process.env.RESET_SECRET;
  if(!key||key.length<32)throw Error("Configura RESET_SECRET");
  return createHmac("sha256",key).update("reset-v1/"+id).digest("base64url");
}
async function allowed(tx:Tx,key:string,max:number,now:Date){
  const expired=sql`${resetLimits.since} <= ${new Date(+now-3600000).toISOString()}::timestamptz`;
  const [r]=await tx.insert(resetLimits).values({key:digest(key),since:now,hits:1})
    .onConflictDoUpdate({target:resetLimits.key,set:{since:sql`case when ${expired} then excluded.since else ${resetLimits.since} end`,hits:sql`case when ${expired} then 1 else least(${resetLimits.hits}+1,1000) end`}}).returning();
  return r.hits<=max;
}
async function issue(tx:Tx,userId:number,now:Date){
  const id=randomBytes(32).toString("hex");
  await tx.insert(passwordResets).values({id,userId,digest:digest(token(id)),expiresAt:new Date(+now+1800000)});
  await tx.insert(outbox).values({kind:"password_reset",payload:{id},dedupeKey:"restablecer:"+id});
}
export async function requestReset(db:DB,email:string,ip:string,now=new Date()){
  if(!process.env.RESET_SECRET || process.env.RESET_SECRET.length<32)return;
  await db.transaction(async tx=>{
    const addr=email.trim().toLowerCase();
    if(!await allowed(tx,"ip:"+ip,20,now)||!await allowed(tx,"email:"+addr,3,now))return;
    const [u]=await tx.select({id:users.id}).from(users).where(eq(users.email,addr));
    if(u)await issue(tx,u.id,now);
  });
}
export async function assistReset(db:DB,actorId:number,ticketId:number){
  return db.transaction(async tx=>{
    const [actor]=await tx.select().from(users).where(eq(users.id,actorId));
    if(!actor||!["staff","admin"].includes(actor.role))return false;
    const [req]=await tx.select({id:players.userId}).from(tickets).innerJoin(players,eq(players.userId,tickets.owner))
      .innerJoin(clubMembers,eq(clubMembers.playerId,players.id)).where(and(eq(tickets.id,ticketId),eq(clubMembers.role,"captain"),isNull(clubMembers.leftAt))).limit(1);
    if(!req?.id||!await allowed(tx,"asistido:"+req.id,3,new Date()))return false;
    await issue(tx,req.id,new Date());
    await tx.insert(auditLog).values({action:"assisted_reset",entity:"ticket",entityId:ticketId,actorId,data:{account:req.id}});
    return true;
  });
}
export async function changePassword(db:DB,raw:string,pw:string,now=new Date()){
  if(!/^[A-Za-z0-9_-]{43}$/.test(raw)||pw.length<10||pw.length>128)return false;
  return db.transaction(async tx=>{
    const [found]=await tx.select().from(passwordResets).where(eq(passwordResets.digest,digest(raw)));
    if(!found)return false;
    await tx.select({id:users.id}).from(users).where(eq(users.id,found.userId)).for("update");
    const [valid]=await tx.update(passwordResets).set({usedAt:now}).where(and(eq(passwordResets.id,found.id),isNull(passwordResets.usedAt),gt(passwordResets.expiresAt,now))).returning();
    if(!valid)return false;
    await tx.update(users).set({passwordHash:hashPassword(pw),loginAttempts:0,loginWindow:null}).where(eq(users.id,valid.userId));
    await tx.update(passwordResets).set({usedAt:now}).where(and(eq(passwordResets.userId,valid.userId),isNull(passwordResets.usedAt)));
    await tx.delete(sessions).where(eq(sessions.userId,valid.userId));
    return true;
  });
}
export async function deliverReset(db:DB,id:string){
  const [row]=await db.select({email:users.email}).from(passwordResets).innerJoin(users,eq(users.id,passwordResets.userId))
    .where(and(eq(passwordResets.id,id),isNull(passwordResets.usedAt),gt(passwordResets.expiresAt,new Date())));
  if(!row)return;
  const origin=new URL(process.env.RESET_ORIGIN??"");
  const local=["localhost","127.0.0.1"].includes(origin.hostname);
  if(!local&&origin.protocol!=="https:")throw Error("Se necesita HTTPS");
  const link=new URL("/recuperar",origin);link.searchParams.set("token",token(id));
  if(local){console.info("[Buzón local de recuperación]",row.email,link.href);return;}
  if(!process.env.RESEND_API_KEY||!process.env.CLUB_MAIL_FROM)throw Error("Configura el transporte de correo");
  const res=await fetch("https://api.resend.com/emails",{method:"POST",signal:AbortSignal.timeout(8000),
    headers:{Authorization:"Bearer "+process.env.RESEND_API_KEY,"Content-Type":"application/json","Idempotency-Key":"reset-"+id},
    body:JSON.stringify({from:process.env.CLUB_MAIL_FROM,to:[row.email],subject:"Recuperar tu acceso a FASE1",text:"Este enlace caduca en 30 minutos. "+link.href})});
  if(!res.ok)throw Error("Entrega pendiente: HTTP "+res.status);
}
