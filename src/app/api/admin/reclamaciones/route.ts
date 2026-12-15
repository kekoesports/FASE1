import { currentUser } from "@/lib/auth";
import { can } from "@/lib/permissions";
import { openDisputes } from "@/lib/queries";
import { getDb } from "@/db";
import { tickets } from "@/db/schema";
import { and, desc, like, ne } from "drizzle-orm";

export async function GET() {
  const user = await currentUser();
  if (!user || !can(user.role,"disputes.resolve")) return new Response(null,{status:403});
  const rows = await openDisputes();
  const incidents=await getDb().select().from(tickets).where(and(like(tickets.requestKey,"akros-%"),ne(tickets.status,"closed"))).orderBy(desc(tickets.id));
  return Response.json([
    ...incidents.map(t=>({id:-t.id,title:t.subject,club:"Integridad CS2",matchId:t.matchId})),
    ...rows.map(({d,t,opener})=>({id:d.id,title:t.name,club:opener.name}))
  ],{headers:{"Cache-Control":"no-store"}});
}
