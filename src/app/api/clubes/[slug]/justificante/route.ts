import {and,eq} from "drizzle-orm";
import {getDb} from "@/db";
import {clubAgreements,clubs} from "@/db/schema";
import {canRepresentClub} from "@/lib/club-agreement";
import {currentUser} from "@/lib/auth";
import {mesaPolicy} from "@/lib/mesa-policy";

export async function GET(_request:Request,{params}:{params:Promise<{slug:string}>}){
  const u=await currentUser();
  const unavailable=()=>new Response(null,{status:404,headers:{"Cache-Control":"private, no-store"}});
  if(!u)return unavailable();
  const {slug}=await params;
  const db=getDb();
  const [club]=await db.select({id:clubs.id,name:clubs.name}).from(clubs).where(eq(clubs.slug,slug));
  if(!club)return unavailable();
  if(u.role!=="admin" && !await canRepresentClub(db,u.id,slug))return unavailable();
  const [r]=await db.select().from(clubAgreements).where(and(eq(clubAgreements.clubId,club.id),eq(clubAgreements.documentHash,mesaPolicy.sha256)));
  if(!r)return unavailable();
  return Response.json({justificante:r.id,club:club.name,clubId:club.id,representante:r.signerName,fechaUTC:r.signedAt,version:r.version,documento:mesaPolicy.path,sha256:r.documentHash,declaracion:r.declaration},{
    headers:{"Cache-Control":"private, no-store","Content-Disposition":'attachment; filename="aceptacion-mesa-de-clubes.json"'},
  });
}

