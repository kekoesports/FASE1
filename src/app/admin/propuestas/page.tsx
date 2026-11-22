import { eq } from "drizzle-orm";
import { contactTopics, isContactTopic } from "@/lib/contact-topics";
import { revalidatePath } from "next/cache";
import { desc } from "drizzle-orm";
import { getDb } from "@/db";
import { partnerInquiries } from "@/db/schema";
import { requirePermission } from "@/lib/guard";
import { fmtDate } from "@/lib/format";
async function attend(f: FormData) {
  "use server";
  await requirePermission("sponsors.edit");
  const id = Number(f.get("id"));
  if (Number.isSafeInteger(id) && id > 0)
    await getDb()
      .update(partnerInquiries)
      .set({ handledAt: new Date() })
      .where(eq(partnerInquiries.id, id));
  revalidatePath("/admin/propuestas");
}
export default async function Propuestas() {
  await requirePermission("sponsors.edit");
  const rows = await getDb()
    .select()
    .from(partnerInquiries)
    .orderBy(desc(partnerInquiries.id));
  return (
    <>
      <h1 className="display-title">Bandeja de contacto</h1>
      {rows.length ? (
        rows.map((row) => (
          <article key={row.id} className="op-card">
            <small>
              {isContactTopic(row.topic)
                ? contactTopics[row.topic].label
                : "Contacto"}{" "}
              · {fmtDate(row.createdAt)}
            </small>
            <h2>{row.brand}</h2>
            <a className="link" href={"mailto:" + row.email}>
              {row.email}
            </a>
            <p className="whitespace-pre-wrap break-words">{row.proposal}</p>
            {row.handledAt ? (
              <small>Atendido · {fmtDate(row.handledAt)}</small>
            ) : (
              <form action={attend}>
                <input type="hidden" name="id" value={row.id} />
                <button className="link">Marcar como atendido</button>
              </form>
            )}
          </article>
        ))
      ) : (
        <p>Todavía no hay mensajes.</p>
      )}
    </>
  );
}

export const metadata={title:"Bandeja de contacto · Panel"};
