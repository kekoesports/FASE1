import { and, eq } from "drizzle-orm";
import type { DB } from "../src/db";
import { auditLog, sponsors } from "../src/db/schema";

/** Imports the three proposed campaigns once into the creator demo. Later edits belong to ADMIN. */
export async function seedSponsorCampaigns(db:DB) {
  await db.transaction(async tx=>{
    const action="demo_brand_campaigns_v1";
    const [done]=await tx.select({id:auditLog.id}).from(auditLog).where(eq(auditLog.action,action)).limit(1);
    if(done)return;
    const proposals=[
      {name:"SOCIALPRO",creative:"socialpro",sort:10,partnerClass:"principal",tier:"principal",url:"https://socialpro.es/para-creadores#aplica",
        headline:"¿Creas contenido de gaming?",description:"Presenta tu canal a SocialPro para trabajar con marcas que encajen con tu comunidad."},
      {name:"Ciudad Autónoma de Melilla",creative:"melilla",sort:20,partnerClass:"institucional",tier:"colaborador",url:"https://www.melillaturismo.com/descubre/melilla-la-vieja/",
        headline:"Descubre Melilla desde sus murallas.",description:"Recorre la ciudadela sobre el Mediterráneo con la guía de Turismo de Melilla."},
      {name:"NIMA",creative:"nima",sort:30,partnerClass:"tecnologia",tier:"colaborador",url:"https://nima3d.es/impresion-3d",
        headline:"Dale forma al trofeo de tu club.",description:"Lleva tu escudo del archivo 3D a la vitrina. Envía tu modelo o pide un diseño a medida a NIMA."},
    ] as const;
    // Keep the institutional name consistent across the existing demo tournament placements.
    await tx.update(sponsors).set({name:"Ciudad Autónoma de Melilla",partnerClass:"institucional",creative:"melilla",url:proposals[1].url}).where(eq(sponsors.name,"Ayuntamiento de Melilla"));
    for(const proposal of proposals){
      const [home]=await tx.select({id:sponsors.id}).from(sponsors).where(and(eq(sponsors.name,proposal.name),eq(sponsors.placement,"home")));
      if(home)await tx.update(sponsors).set(proposal).where(eq(sponsors.id,home.id));
      else await tx.insert(sponsors).values({...proposal,placement:"home"});
    }
    // ClipHub stays in the sponsor strip and directory.
    await tx.update(sponsors).set({headline:null}).where(and(eq(sponsors.name,"ClipHub"),eq(sponsors.placement,"home"),eq(sponsors.headline,"La jugada que merece un clip.")));
    await tx.insert(auditLog).values({action,entity:"demo"});
  });
}
