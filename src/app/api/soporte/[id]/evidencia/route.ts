import {and,eq} from "drizzle-orm";
import {getDb} from "@/db";
import {tickets,ticketProofs} from "@/db/schema";
import {currentUser} from "@/lib/auth";
import {ticketScope} from "@/lib/support";
export async function GET(_request:Request,{params}:{params:Promise<{id:string}>}){
  const u=await currentUser(),id=Number((await params).id);
  const headers={"Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff"};
  if(!u||!Number.isSafeInteger(id)||id<1||id>2147483647)return new Response(null,{status:404,headers});
  const [p]=await getDb().select({image:ticketProofs.image}).from(tickets).innerJoin(ticketProofs,eq(tickets.id,ticketProofs.ticketId)).where(and(eq(tickets.id,id),ticketScope(u)));
  if(!p)return new Response(null,{status:404,headers});
  return new Response(new Uint8Array(Buffer.from(p.image,"base64")),{headers:{...headers,"Content-Type":"image/webp"}});
}
