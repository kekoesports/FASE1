import { asc } from "drizzle-orm";
import { getDb } from "@/db";
import { games } from "@/db/schema";
import { Flash } from "@/components/flash";
import { Card } from "@/components/ui";
import { toggleGame } from "../actions";

export default async function Juegos({ searchParams }: { searchParams: Promise<{ ok?: string; error?: string }> }) {
  const sp = await searchParams;
  const rows = await getDb().select().from(games).orderBy(asc(games.sort));
  return (
    <>
      <h1 className="m-0 text-4xl font-extrabold uppercase">Juegos</h1>
      <Flash ok={sp.ok} error={sp.error} />
      <Card className="max-w-[640px] p-0">
        {rows.map((g) => (
          <form key={g.id} action={toggleGame} className="flex items-center justify-between gap-4 border-b border-line px-5 py-3 last:border-0">
            <input type="hidden" name="id" value={g.id} /><input type="hidden" name="visible" value={g.visible ? "0" : "1"} />
            <span className="flex items-center gap-3"><span aria-hidden className="size-3.5 rounded" style={{ background: g.accent }} /><span className="flex flex-col"><span className="font-semibold">{g.name}</span><span className="text-[13px] text-muted">{g.visible ? "Visible en la web" : "Oculto: sin card, menú ni rutas"}</span></span></span>
            <button role="switch" aria-checked={g.visible} aria-label={`Mostrar ${g.name}`} className={`inline-flex h-8 w-14 items-center rounded-full px-1 ${g.visible ? "justify-end bg-brand" : "justify-start border border-muted"}`}>
              <span className={`size-6 rounded-full ${g.visible ? "bg-on-brand" : "bg-muted"}`} />
            </button>
          </form>
        ))}
      </Card>
    </>
  );
}
