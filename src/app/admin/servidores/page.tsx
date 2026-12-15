import { hostPresence } from "@/lib/host-presence";
import { RoomMonitor } from "@/components/room-monitor";
import { isCreatorDemo } from "@/lib/creator-demo";
import {redirect} from "next/navigation";
import {ensureAkrosFixture} from "@/lib/akros-fixture";
import { sampleHost } from "@/lib/cs2-host";
import Link from "next/link";
import { eq, desc } from "drizzle-orm";
import { randomUUID } from "node:crypto";
import { getDb } from "@/db";
import { serverRooms, matches } from "@/db/schema";
import { requirePermission, back } from "@/lib/guard";
import { Flash } from "@/components/flash";
import { hostEnabled } from "@/lib/cs2-host";
async function recoveryFixture(){
  "use server";
  await requirePermission("matches.result");
  const id=await ensureAkrosFixture(true);
  redirect("/partidos/"+id+"#akros");
}
async function reopen(f: FormData) {
  "use server";
  await requirePermission("matches.result");
  const id = Number(f.get("id"));
  await getDb().transaction(async (tx) => {
    const [m] = await tx
      .select()
      .from(matches)
      .where(eq(matches.id, id))
      .for("update");
    const [r] = await tx
      .select()
      .from(serverRooms)
      .where(eq(serverRooms.matchId, id))
      .for("update");
    if (
      !r ||
      m.status !== "scheduled" ||
      !["loading", "review", "joining"].includes(r.state)
    )
      return;
    await tx
      .update(serverRooms)
      .set({
        lease: randomUUID(),
        state: r.demo ? "joining" : "loading",
        deadline: new Date(Date.now() + 900000),
        observed: null,
        online: [],
      })
      .where(eq(serverRooms.matchId, id));
  });
  back("/admin/servidores", "ok", "Estado actualizado.");
}
async function simulate(f: FormData) {
  "use server";
  await requirePermission("matches.result");
  if (!isCreatorDemo())
    back("/admin/servidores", "error", "Disponible en la demo local.");
  const [r] = await getDb()
    .select()
    .from(serverRooms)
    .where(eq(serverRooms.matchId, Number(f.get("id"))));
  if (!r?.demo || r.state !== "joining") return;
  const ids = [...r.teamA, ...r.teamB].slice(
    0,
    Number(f.get("count")) === 10 ? 10 : 9,
  );
  await sampleHost(getDb(), r.lease, ids, new Date());
  back("/admin/servidores", "ok", "Lectura simulada registrada.");
}
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ ok?: string; error?: string }>;
}) {
  await requirePermission("matches.result");
  const rows = await getDb()
    .select({ r: serverRooms, status: matches.status })
    .from(serverRooms)
    .innerJoin(matches, eq(matches.id, serverRooms.matchId))
    .orderBy(desc(serverRooms.matchId));
  return (
    <>
      <h1>Servidores de CS2</h1>
      {isCreatorDemo() && <form action={recoveryFixture}><button className="link">Abrir ensayo de reconexión Brisa–KORVAX</button></form>}
      <p>
        {hostEnabled()
          ? "Agente habilitado"
          : "Sin servidor de juego configurado"}
      </p>
      <Flash {...await searchParams} />
      {!rows.length && (
        <p>Las reservas aparecen al completarse los vetos y alineaciones.</p>
      )}
      <RoomMonitor intervalMs={15000} />
      {rows.map(({ r, status }) => (
        <article className="crm-sheet" key={r.matchId}>
          <h2>
            Encuentro #{r.matchId} · {r.demo ? "Simulación" : r.address}
          </h2>
          <p>
            {r.maps.join(" → ")} · {r.online.length}/10 · {r.state === "ready" ? hostPresence(r, status, Date.now()).label : r.state}
          </p>
          <Link className="link" href={"/partidos/" + r.matchId}>
            Abrir sala ↗
          </Link>
          {isCreatorDemo() && r.demo && r.state === "joining" && (
            <form action={simulate}>
              <input type="hidden" name="id" value={r.matchId} />
              <button name="count" value="9">
                Simular nueve titulares
              </button>{" "}
              ·{" "}
              <button name="count" value="10">
                Simular diez titulares
              </button>
            </form>
          )}
          {["loading", "review", "joining"].includes(r.state) && (
            <form action={reopen}>
              <button name="id" value={r.matchId}>
                Reabrir ventana de conexión
              </button>
            </form>
          )}
        </article>
      ))}
    </>
  );
}

export const metadata={title:"Servidores · Panel"};
