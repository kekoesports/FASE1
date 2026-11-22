import {renderRosterRule} from "@/lib/roster-policy";
import { asc, desc, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { games, rules } from "@/db/schema";
import { Flash } from "@/components/flash";
import { Card, StatusPill } from "@/components/ui";
import { currentUser } from "@/lib/auth";
import { can } from "@/lib/permissions";
import { fmtDate } from "@/lib/format";
import { publishRules } from "../actions";

export default async function AdminNormativa({ searchParams }: { searchParams: Promise<{ ok?: string; error?: string }> }) {
  const sp = await searchParams;
  const u = await currentUser();
  const rows = await getDb().select({ r: rules, g: games }).from(rules).innerJoin(games, eq(games.id, rules.gameId)).where(eq(rules.scope,"game")).orderBy(asc(games.sort), desc(rules.effectiveAt));
  return (
    <>
      <h1 className="m-0 text-4xl font-extrabold uppercase">Normativa</h1>
      <Flash ok={sp.ok} error={sp.error} />
      {!can(u?.role, "rules.publish") && <p className="m-0 text-muted">Puedes preparar borradores. Publicarlos lo hace un admin.</p>}
      <Card className="p-0">
        {rows.map(({ r, g }) => (
          <div key={r.id} className="flex flex-wrap items-center gap-4 border-b border-line px-5 py-4 last:border-0">
            <span className="flex-1 font-semibold">{g.name} · versión {r.version}</span>
            <span className="text-sm text-muted">En vigor desde el {fmtDate(r.effectiveAt)}</span>
            <StatusPill status={r.status === "published" ? "published" : "draft"} label={r.status === "published" ? "Publicada" : "Borrador"} />
            {r.status === "draft" && can(u?.role, "rules.publish") && <form action={publishRules}><input type="hidden" name="id" value={r.id} /><button className="min-h-11 rounded-lg bg-brand px-4 font-semibold text-on-brand">Publicar</button></form>}
            <details className="crm-preview"><summary>Vista previa · {g.name} · v{r.version}</summary><article className="crm-editorial"><small>{g.name} · Reglamento v{r.version}</small>{r.sections.map((section,i) => <section key={i}><h3>{i+1}. {section.title}</h3><p className="crm-copy">{renderRosterRule(section.body,g.benchLimit)}</p></section>)}</article></details>
          </div>
        ))}
      </Card>
    </>
  );
}

export const metadata={title:"Normativa · Panel"};
