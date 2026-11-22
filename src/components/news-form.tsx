import {newsSections} from "@/lib/opportunities";
import { AdminPreview } from "@/components/admin-preview";
import { and, asc, desc, eq, ne } from "drizzle-orm";
import { getDb } from "@/db";
import { games, tournaments, type news } from "@/db/schema";
import { saveNews } from "@/app/admin/actions";

const toLocal = (d: Date | null | undefined) => d ? new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16) : "";

export async function NewsForm({ item, canPublish }: { item?: typeof news.$inferSelect; canPublish: boolean }) {
  const [gs, editions] = await Promise.all([
    getDb().select().from(games).orderBy(asc(games.sort)),
    getDb().select({id: tournaments.id, name: tournaments.name, game: games.short}).from(tournaments)
      .innerJoin(games, eq(games.id, tournaments.gameId)).where(and(ne(tournaments.status,"draft"), eq(games.visible,true)))
      .orderBy(desc(tournaments.startsAt)),
  ]);
  const f = "rounded-lg border border-line bg-surface px-3 py-2.5 text-ink";
  return (
    <form action={saveNews} className="flex max-w-[860px] flex-col gap-4">
      <label>Sección editorial<select name="section" className={f} defaultValue={item?.section??"competicion"}>{Object.entries(newsSections).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></label>{item && <input type="hidden" name="id" value={item.id} />}
      <label className="flex flex-col gap-1.5 text-sm text-muted">Título<input name="title" required defaultValue={item?.title} className={`${f} text-lg`} /></label>
      <label className="flex flex-col gap-1.5 text-sm text-muted">Entradilla<textarea name="excerpt" rows={2} defaultValue={item?.excerpt} className={f} /></label>
      <label className="flex flex-col gap-1.5 text-sm text-muted">Cuerpo de la noticia<textarea name="body" rows={10} aria-describedby="body-format" defaultValue={item?.body} className={f} /></label>
      <p id="body-format" className="text-sm text-muted">Separa los párrafos con una línea en blanco. Usa «## » para un subtítulo, «- » para una lista y **texto** para destacar una frase.</p>
      <label className="flex flex-col gap-1.5 text-sm text-muted">Torneo relacionado<select name="tournamentId" defaultValue={item?.tournamentId ?? ""} className={f}><option value="">Sin torneo</option>{editions.map(t => <option key={t.id} value={t.id}>{t.game} · {t.name}</option>)}</select>
        <small>La noticia mostrará sus premios, formato, horarios y acceso a la ficha.</small>
      </label>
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
