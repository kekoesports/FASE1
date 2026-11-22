import {pageMeta} from "@/lib/seo";
import {RulesReferences} from "@/components/rules-references";
import { notFound } from "next/navigation";
import { SectionTitle, Card } from "@/components/ui";
import { gameBySlug, publishedRules } from "@/lib/queries";
import { fmtDate } from "@/lib/format";
import { RulesSearch } from "@/components/rules-search";

export async function generateMetadata({params}:{params:Promise<{game:string}>}){const g=await gameBySlug((await params).game);return g?pageMeta("Normativa de "+g.name,"Consulta normativa del circuito amateur y semiprofesional de "+g.name+" en España.","/"+g.slug+"/normativa"):{};}
export default async function Normativa({ params }: { params: Promise<{ game: string }> }) {
  const g = await gameBySlug((await params).game);
  if (!g) notFound();
  const r = await publishedRules(g.id);
  if (!r) return <><p>Aún no hay normativa publicada.</p><RulesReferences game={g.slug}/></>;
  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-2">
        <SectionTitle as="h1">Normativa</SectionTitle>
        {g.slug === "counter-strike-2" && <p>Cada convocatoria admite cinco titulares y hasta dos suplentes. La capitanía puede designar además un coach en la hoja de cada partido.</p>}
        <span className="text-muted">Versión {r.version} · en vigor desde el {fmtDate(r.effectiveAt)}</span>
      </div>
      <div className="flex flex-wrap gap-10">
        <aside className="flex min-w-0 flex-[1_1_260px] flex-col gap-4 self-start lg:sticky lg:top-24">
          <RulesSearch sections={r.sections} />
          <Card className="p-5">
            <nav aria-label="Índice"><ol className="m-0 list-none p-0">
              {r.sections.map((s, i) => <li key={i}><a href={`#art-${i + 1}`} className="flex min-h-11 items-center gap-3 no-underline hover:text-[var(--accent)]"><span className="font-mono text-[13px] text-muted">{String(i + 1).padStart(2, "0")}</span>{s.title}</a></li>)}
            </ol></nav>
          </Card>

        </aside>
        <article className="flex min-w-0 flex-[999_1_560px] flex-col gap-8">
          {r.sections.map((s, i) => (
            <section key={i} id={`art-${i + 1}`} className="scroll-mt-24">
              <h2 className="m-0 mb-3 text-[26px] font-extrabold"><span className="mr-3 font-mono text-[var(--accent)]">{i + 1}.</span>{s.title}</h2>
              <p className="m-0 max-w-[68ch] text-[17px] leading-relaxed text-ink/90">{s.body}</p>
            </section>
          ))}
        <RulesReferences game={g.slug}/></article>
      </div>
    </div>
  );
}
