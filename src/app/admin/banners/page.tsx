import { AdminPreview } from "@/components/admin-preview";
import { asc, eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { homeBanners } from "@/db/schema";
import { requirePermission, back } from "@/lib/guard";
import { Flash } from "@/components/flash";
const path = "/admin/banners";
const localPath = z
  .string()
  .max(400)
  .regex(/^\/(?!\/)[^\\\s]*$/);
const bannerSchema = z.object({
  title: z.string().trim().min(2).max(80),
  description: z.string().trim().max(180),
  label: z.string().trim().min(2).max(50),
  href: localPath,
  artwork: z.union([
    z.enum(["/arena.webp", "/equipo-arena.webp"]),
    z.url({ protocol: /^https$/ }).max(800),
  ]),
  sort: z.coerce.number().int().min(0).max(10000),
});
async function save(f: FormData) {
  "use server";
  await requirePermission("news.publish");
  const parsed = bannerSchema.safeParse(Object.fromEntries(f));
  if (!parsed.success)
    back(
      path,
      "error",
      "Revisa los textos, la ruta interna, el orden y la imagen.",
    );
  const values = { ...parsed.data, active: f.has("active") };
  if (f.get("id")) {
    await getDb()
      .update(homeBanners)
      .set(values)
      .where(eq(homeBanners.id, Number(f.get("id"))));
  } else {
    await getDb().insert(homeBanners).values(values);
  }
  back(path, "ok", "Banner guardado.");
}
function BannerForm({ row }: { row?: typeof homeBanners.$inferSelect }) {
  return (
    <form className="op-form" action={save}>
      <h2>{row?.title ?? "Nuevo banner"}</h2>
      {row && <input type="hidden" name="id" value={row.id} />}
      <label>
        Título
        <input required name="title" maxLength={80} defaultValue={row?.title} />
      </label>
      <label>
        Texto de apoyo
        <input
          name="description"
          maxLength={180}
          defaultValue={row?.description}
        />
      </label>
      <label>
        Botón
        <input required name="label" maxLength={50} defaultValue={row?.label} />
      </label>
      <label>
        Destino dentro de FASE1
        <input required name="href" defaultValue={row?.href ?? "/equipo"} />
      </label>
      <label>
        Imagen de campaña
        <input
          name="artwork"
          required
          list="fondos"
          defaultValue={row?.artwork ?? "/equipo-arena.webp"}
        />
        <small>Elige un fondo o pega una URL HTTPS.</small>
      </label>
      <label>
        Orden
        <input
          name="sort"
          required
          type="number"
          min={0}
          max={10000}
          defaultValue={row?.sort ?? 10}
        />
      </label>
      <label>
        <span>
          <input
            type="checkbox"
            name="active"
            defaultChecked={row?.active ?? true}
          />{" "}
          Visible
        </span>
      </label>
      <AdminPreview kind="banner" />
      <button className="cta">Guardar banner</button>
    </form>
  );
}
export default async function Banners({
  searchParams,
}: {
  searchParams: Promise<{ ok?: string; error?: string }>;
}) {
  await requirePermission("news.publish");
  const rows = await getDb()
    .select()
    .from(homeBanners)
    .orderBy(asc(homeBanners.sort), asc(homeBanners.id));
  return (
    <>
      <h1 className="display-title">Banners de portada</h1>
      <Flash {...await searchParams} />
      <p>
        El torneo destacado abre el carrusel. Las campañas visibles aparecen a
        continuación por orden.
      </p>
      <datalist id="fondos">
        <option value="/equipo-arena.webp" />
        <option value="/arena.webp" />
      </datalist>
      {rows.map((row) => (
        <BannerForm key={row.id} row={row} />
      ))}
      <BannerForm />
    </>
  );
}

export const metadata={title:"Banners · Panel"};
