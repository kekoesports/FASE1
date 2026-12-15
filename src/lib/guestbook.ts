import { and, eq, desc, sql } from "drizzle-orm";
import type { DB } from "@/db";
import { players, profileSignatures as signatures } from "@/db/schema";
import { admitted } from "./membership";
import { signatureText } from "./signature-text";

export async function leaveSignature(db:DB, userId:number, nick:string, text:unknown) {
  const message=signatureText(text);
  if (!message) return "Escribe entre 3 y 160 caracteres de texto respetuoso, sin enlaces ni imágenes.";
  return db.transaction(async tx=>{
    const [writer]=await tx.select().from(players).where(eq(players.userId,userId)).for("update");
    const [target]=await tx.select().from(players).where(eq(players.nick,nick));
    if (!writer || writer.isMinor || !target || target.isMinor || writer.id===target.id || !await admitted(tx,userId))
      return "Esta cuenta no puede firmar este perfil.";
    const [daily]=await tx.select({n:sql<number>`count(*)::int`}).from(signatures).where(and(eq(signatures.author,writer.id),sql`${signatures.createdAt} > now() - interval '24 hours'`));
    if(daily.n>=5) return "Ya has enviado cinco firmas en las últimas 24 horas.";
    const rows=await tx.insert(signatures).values({recipient:target.id,author:writer.id,message}).onConflictDoNothing().returning({id:signatures.id});
    return rows.length?"Firma enviada para aprobación.":"Ya has enviado una firma a este perfil.";
  });
}
export async function moderateSignature(db:DB,userId:number,nick:string,id:number,decision:string) {
  if (!Number.isSafeInteger(id) || id<1 || !["approved","hidden"].includes(decision)) return false;
  const owner=db.select({id:players.id}).from(players).where(and(eq(players.userId,userId),eq(players.nick,nick),eq(players.isMinor,false)));
  const rows=await db.update(signatures).set({status:decision}).where(and(eq(signatures.id,id),
    sql`${signatures.recipient} = (${owner})`, decision==="approved"?eq(signatures.status,"pending"):sql`${signatures.status} in ('pending','approved')`)).returning({id:signatures.id});
  return !!rows.length;
}
export function readSignatures(db:DB,recipient:number,status:"pending"|"approved",offset=0) {
  return db.select({id:signatures.id,nick:players.nick,message:signatures.message,date:signatures.createdAt})
    .from(signatures).innerJoin(players,eq(players.id,signatures.author)).where(and(eq(signatures.recipient,recipient),
      eq(signatures.status,status),eq(players.isMinor,false))).orderBy(desc(signatures.id)).limit(11).offset(offset);
}
