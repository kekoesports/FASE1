import {newsSections} from "@/lib/opportunities";
import { AdminPreview } from "@/components/admin-preview";
import { asc } from "drizzle-orm";
import { getDb } from "@/db";
import { games, type news } from "@/db/schema";
import { saveNews } from "@/app/admin/actions";

const toLocal = (d: Date | null | undefined) => d ? new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16) : "";

export async function NewsForm({ item, canPublish }: { item?: typeof news.$inferSelect; canPublish: boolean }) {
  const gs = await getDb().select().from(games).orderBy(asc(games.sort));
  const f = "rounded-lg border border-line bg-surface px-3 py-2.5 text-ink";
  return (
    <form action={saveNews} className="flex max-w-[860px] flex-col gap-4">
      <label>Sección editorial<select name="section" className={f} defaultValue={item?.section??"competicion"}>{Object.entries(newsSections).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></label>{item && <input type="hidden" name="id" value={item.id} />}
      <label className="flex flex-col gap-1.5 text-sm text-muted">Título<input name="title" required defaultValue={item?.title} className={`${f} text-lg`} /></label>
      <label className="flex flex-col gap-1.5 text-sm text-muted">Entradilla<textarea name="excerpt" rows={2} defaultValue={item?.excerpt} className={f} /></label>
      <label className="flex flex-col gap-1.5 text-sm text-muted">Cuerpo (separa párrafos con una línea en blanco)<textarea name="body" rows={10} defaultValue={item?.body} className={f} /></label>
      <div className="flex flex-wrap gap-4">
        <label className="flex flex-col gap-1.5 text-sm text-muted">Juego<select name="gameId" defaultValue={item?.gameId ?? ""} className={`${f} min-h-11`}><option value="">Liga (todos)</option>{gs.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}</select></label>
        <label className="flex flex-1 flex-col gap-1.5 text-sm text-muted">Texto alternativo de la portada<input name="coverAlt" defaultValue={item?.coverAlt} className={`${f} min-h-11`} /></label>
      </div>
      <div className="flex flex-wrap items-end gap-4">
        <label className="flex flex-col gap-1.5 text-sm text-muted">Estado<select name="status" defaultValue={item?.status ?? "draft"} className={`${f} min-h-11`}>
          <option value="draft">Borrador</option>
          <option value="scheduled" disabled={!canPublish}>Programada</option>
          <option value="published" disabled={!canPublish}>Publicada</option>
        </select></label>
        <label className="flex flex-col gap-1.5 text-sm text-muted">Fecha de publicación<input type="datetime-local" name="publishAt" defaultValue={toLocal(item?.publishAt)} className={`${f} min-h-11`} /></label>
        <label className="flex min-h-11 items-center gap-2 text-[15px]"><input type="checkbox" name="featured" defaultChecked={item?.featured} className="size-5 accent-[#2EE6C5]" />Destacada en la Home</label>
      </div>
      <AdminPreview kind="news" />
      <button className="min-h-12 self-start rounded-lg bg-brand px-6 font-semibold text-on-brand">Guardar</button>
    </form>
  );
}
