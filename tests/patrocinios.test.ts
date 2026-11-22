import { eq } from "drizzle-orm";
import { expect, it } from "vitest";
import { freshDb } from "./helpers";
import { sponsors } from "../src/db/schema";
import { seedSponsorCampaigns } from "../scripts/demo-patrocinadores";

it("instala las tres creatividades de portada y respeta las ediciones posteriores de ADMIN",async()=>{
  const db=await freshDb();
  try {
    await db.insert(sponsors).values({name:"ClipHub",url:"/contacto",placement:"home",headline:"La jugada que merece un clip."});
    await seedSponsorCampaigns(db);
    const rows=await db.select().from(sponsors).where(eq(sponsors.placement,"home"));
    expect(rows.filter(r=>["nima","melilla","socialpro"].includes(r.creative)&&r.active&&r.headline)).toHaveLength(3);
    expect(rows.find(r=>r.name==="ClipHub")).toMatchObject({headline:null,active:true});
    const nima=rows.find(r=>r.creative==="nima")!;
    expect(nima).toMatchObject({partnerClass:"tecnologia",url:"https://nima3d.es/impresion-3d"});
    await db.update(sponsors).set({headline:"Nueva edición",active:false}).where(eq(sponsors.id,nima.id));
    await seedSponsorCampaigns(db);
    const again=await db.select().from(sponsors).where(eq(sponsors.creative,"nima"));
    expect(again).toHaveLength(1);
    expect(again[0]).toMatchObject({headline:"Nueva edición",active:false});
  } finally {await db.$client.end();}
});
