import { desc } from "drizzle-orm";
import { getDb } from "@/db";
import { partnerInquiries } from "@/db/schema";
import { requirePermission } from "@/lib/guard";
import { fmtDate } from "@/lib/format";
export default async function Propuestas() {
  await requirePermission("sponsors.edit");
  const rows = await getDb()
    .select()
    .from(partnerInquiries)
    .orderBy(desc(partnerInquiries.id));
  return (
    <>
      <h1 className="display-title">Propuestas de marcas</h1>
      {rows.length ? (
        rows.map((row) => (
          <article key={row.id} className="op-card">
            <small>{fmtDate(row.createdAt)}</small>
            <h2>{row.brand}</h2>
            <a className="link" href={"mailto:" + row.email}>
              {row.email}
            </a>
            <p className="whitespace-pre-wrap break-words">{row.proposal}</p>
          </article>
        ))
      ) : (
        <p>Todavía no hay propuestas de patrocinio.</p>
      )}
    </>
  );
}
