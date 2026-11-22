import { partnerDesigns } from "@/lib/partner-designs";
import { requirePermission } from "@/lib/guard";
import { AdminPreview } from "@/components/admin-preview";
import { asc, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { sponsors, games, tournaments } from "@/db/schema";
import { Flash } from "@/components/flash";
import { Card } from "@/components/ui";
import { addSponsor, updateSponsor } from "../actions";
import { fmtDate } from "@/lib/format";

export default async function Patrocinadores({
  searchParams,
}: {
  searchParams: Promise<{ ok?: string; error?: string }>;
}) {
  await requirePermission("sponsors.edit");
  const sp = await searchParams;
  const rows = await getDb()
    .select()
    .from(sponsors)
    .orderBy(asc(sponsors.tier), asc(sponsors.sort));
  const gs = await getDb().select().from(games).orderBy(asc(games.sort));
  const events = await getDb()
    .select({
      name: tournaments.name,
      slug: tournaments.slug,
      game: games.slug,
    })
    .from(tournaments)
    .innerJoin(games, eq(games.id, tournaments.gameId))
    .orderBy(asc(tournaments.name));
  const placementFields = (scope = "home", category = "general") => (
    <>
      <label className="min-w-0 max-w-full">
        Ubicación
        <select className={f+" max-w-full min-w-0"} name="placement" defaultValue={scope}>
          <option value="home">Home</option><option value="directorio">Solo directorio de partners</option>
          {gs.map((g) => (
            <option key={g.id} value={g.slug}>
              {g.name}
            </option>
          ))}
          <optgroup label="Fichas de torneo">
            {events.map((t) => (
              <option key={t.slug} value={t.game + "/" + t.slug}>
                {t.name} · {t.game}
              </option>
            ))}
          </optgroup>
        </select>
      </label>
      <label>
        Categoría
        <select className={f} name="category" defaultValue={category}>
          <option value="general">General</option>
          <option value="regulated">Apuestas</option>
        </select>
      </label>
      <label>
        <input type="checkbox" name="reviewed" /> He revisado esta campaña de
        apuestas para CS2
      </label>
    </>
  );
  const directoryClass=(value="general")=><label>Familia de partner<select name="partnerClass" defaultValue={value}><option value="general">Colaborador</option><option value="tecnologia">Tecnológico</option><option value="institucional">Institucional</option></select></label>;
  const creativeFields = (
    headline = "",
    description = "",
    creative = "studio",
  ) => (
    <fieldset className="creative-fields">
      <legend>Banner publicitario de portada</legend>
      <label>
        Titular
        <input name="headline" maxLength={100} defaultValue={headline} />
      </label>
      <label>
        Texto
        <input name="description" maxLength={200} defaultValue={description} />
      </label>
      <label>
        Diseño
        <select name="creative" defaultValue={creative}>
          <option value="studio">Estudio</option>
          <option value="video">Vídeo</option>
          <option value="city">Institucional</option>
          <option value="servers">Servidores</option>
          {Object.entries(partnerDesigns).map(([key,brand])=><option key={key} value={key}>{brand.name}</option>)}
        </select>
      </label>
      <small>
        Se muestra con titular, campaña activa y ubicación «Solo Home».
      </small>
    </fieldset>
  );
  const f = "min-h-11 rounded-lg border border-line bg-surface-2 px-3 text-ink";
  return (
    <>
      <h1 className="m-0 text-4xl font-extrabold uppercase">Patrocinadores</h1>
      <Flash ok={sp.ok} error={sp.error} />
      <p className="m-0 text-muted">
        Cada campaña se publica únicamente en la ubicación elegida. Las campañas
        de apuestas solo se pueden asignar a CS2 tras revisar su elegibilidad.
      </p>
      <Card className="flex flex-col p-0">
        {rows.map((s) => (
          <form
            key={s.id}
            action={updateSponsor}
            className="flex flex-wrap items-center gap-4 border-b border-line px-5 py-3 last:border-0"
          >
            <input type="hidden" name="id" value={s.id} />
            <label className="flex items-center gap-2 text-sm text-muted">
              Orden
              <input
                name="sort"
                type="number"
                defaultValue={s.sort}
                className={`${f} w-20`}
              />
            </label>
            {placementFields(s.placement, s.category)}
            {directoryClass(s.partnerClass)}{creativeFields(s.headline ?? "", s.description ?? "", s.creative)}
            <span className="flex-1 font-semibold">{s.name}</span>
            <span className="text-sm text-muted">
              {s.tier === "principal" ? "Principal" : "Colaborador"}
              {s.validUntil ? ` · vigente hasta ${fmtDate(s.validUntil)}` : ""}
            </span>
            <label className="flex min-h-11 items-center gap-2 text-sm">
              <input
                type="checkbox"
                name="active"
                defaultChecked={s.active}
                className="size-5 accent-[#2EE6C5]"
              />
              Activo
            </label>
            <AdminPreview kind="sponsor" name={s.name} expired={!!s.validUntil && s.validUntil <= new Date()} />
            <button className="min-h-11 rounded-lg border border-line px-4 text-sm font-semibold">
              Guardar
            </button>
          </form>
        ))}
      </Card>
      <h2 className="m-0 text-2xl font-extrabold uppercase">Añadir</h2>
      <form action={addSponsor} className="flex flex-wrap items-end gap-3">
        <label className="flex flex-col gap-1 text-sm text-muted">
          Nombre
          <input name="name" required className={f} />
        </label>
        <label className="flex flex-col gap-1 text-sm text-muted">
          Enlace
          <input name="url" required placeholder="https://" className={f} />
        </label>
        {placementFields()}
        {directoryClass()}{creativeFields()}
        <label className="flex flex-col gap-1 text-sm text-muted">
          Nivel
          <select name="tier" className={f}>
            <option value="colaborador">Colaborador</option>
            <option value="principal">Principal</option>
          </select>
        </label>
        <label className="flex flex-col gap-1 text-sm text-muted">
          Orden
          <input
            name="sort"
            type="number"
            defaultValue={10}
            className={`${f} w-20`}
          />
        </label>
        <AdminPreview kind="sponsor" />
        <button className="min-h-11 rounded-lg bg-brand px-5 font-semibold text-on-brand">
          Añadir
        </button>
      </form>
    </>
  );
}

export const metadata={title:"Patrocinadores · Panel"};
