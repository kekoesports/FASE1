import Link from "next/link";
import { desc, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { communityBriefs, games } from "@/db/schema";
import { Flash } from "@/components/flash";
import { requirePermission } from "@/lib/guard";
import { briefStates } from "@/components/community-lab";
import { reviewBrief } from "@/app/creadores/retos/actions";
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ ok?: string; error?: string }>;
}) {
  await requirePermission("users.manage");
  const rows = await getDb()
    .select({ b: communityBriefs, g: games.name })
    .from(communityBriefs)
    .innerJoin(games, eq(games.id, communityBriefs.gameId))
    .orderBy(desc(communityBriefs.created));
  return (
    <>
      <h1>Propuestas de comunidad</h1>
      <Flash {...await searchParams} />
      {!rows.length && <p>Sin propuestas recibidas.</p>}
      {rows.map(({ b, g }) => (
        <article className="crm-sheet" key={b.id}>
          <h2>{b.title}</h2>
          <p>
            {g} · {b.mode === "duelo" ? "Reto 1v1" : "Organización asistida"} ·{" "}
            {b.capacity} plazas · {b.startsAt.toLocaleDateString("es-ES")} ·{" "}
            {briefStates[b.state]}
          </p>
          <a className="link" href={b.channel}>
            Ver canal
          </a>{" "}
          · <a href={"mailto:" + b.email}>{b.email}</a>
          {["pending", "review"].includes(b.state) && (
            <form action={reviewBrief}>
              <input type="hidden" name="id" value={b.id} />
              {b.state === "pending" && (
                <button name="op" value="review">
                  Tomar solicitud
                </button>
              )}{" "}
              ·{" "}
              <Link
                href={
                  "/admin/creadores-invitados?correo=" +
                  encodeURIComponent(b.email)
                }
              >
                Preparar invitación
              </Link>{" "}
              ·{" "}
              <button name="op" value="closed">
                Cerrar solicitud
              </button>
            </form>
          )}
          {b.state === "open" && (
            <Link href={"/creadores/retos/" + b.id}>Abrir reto ↗</Link>
          )}
        </article>
      ))}
    </>
  );
}

export const metadata={title:"Comunidades · Panel"};
