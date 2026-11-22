import { and, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { auditLog, gameLinks, players, socialClaims } from "@/db/schema";
import { back, requirePermission } from "@/lib/guard";

async function review(f: FormData) {
  "use server";
  const admin=await requirePermission("users.manage");
  const id=Number(f.get("player")), challenge=String(f.get("challenge"));
  const approve=f.get("decision")==="approve";
  const result=await getDb().transaction(async tx=>{
    const [claim]=await tx.select().from(socialClaims).where(and(eq(socialClaims.playerId,id),eq(socialClaims.challenge,challenge))).for("update");
    if(!claim) return "La solicitud ha cambiado.";
    if(approve) {
      const [p]=await tx.select().from(players).where(eq(players.id,id));
      await tx.delete(gameLinks).where(and(eq(gameLinks.playerId,id),eq(gameLinks.provider,"twitter")));
      const [saved]=await tx.insert(gameLinks).values({playerId:id,provider:"twitter",subject:claim.handle,label:"@"+claim.handle,publicLabel:!p.isMinor}).onConflictDoNothing().returning();
      if(!saved) tx.rollback();
    }
    await tx.delete(socialClaims).where(eq(socialClaims.playerId,id));
    await tx.insert(auditLog).values({actorId:admin.id,action:approve?"x_verified":"x_rejected",entity:"player",entityId:id});
    return null;
  }).catch(e=>{if(e?.message==="Rollback")return "Esa cuenta ya pertenece a otro jugador.";throw e;});
  back("/admin/usuarios",result?"error":"ok",result??"Revisión guardada.");
}
export async function SocialReviews() {
  const rows=await getDb().select({claim:socialClaims,nick:players.nick}).from(socialClaims).innerJoin(players,eq(players.id,socialClaims.playerId));
  return <section className="hub-panel"><h2>Verificación de X / Twitter</h2>{!rows.length && <p>Sin solicitudes pendientes.</p>}
    {rows.map(({claim,nick})=><form action={review} key={claim.playerId} className="op-form">
      <input type="hidden" name="player" value={claim.playerId}/><input type="hidden" name="challenge" value={claim.challenge}/>
      <p>{nick} · <a className="link" href={"https://x.com/"+claim.handle} target="_blank" rel="noreferrer">@{claim.handle} ↗</a></p>
      <p>Comprueba que su biografía contiene <code>{claim.challenge}</code>.</p>
      <div><button className="cta" name="decision" value="approve">Confirmar código</button> <button name="decision" value="reject" className="link">Rechazar</button></div>
    </form>)}</section>;
}
