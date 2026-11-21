import { notFound } from "next/navigation";
import Link from "next/link";
import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { matches, type PlayerLine } from "@/db/schema";
import { sheetRoster, sheetTag, savePlayerLines } from "@/lib/player-lines";
import { latestSheets } from "@/lib/map-sheets";
import { requirePermission, back } from "@/lib/guard";
import { DomainError } from "@/lib/competition";
import { Flash } from "@/components/flash";
async function save(f: FormData) {
  "use server";
  const u = await requirePermission("matches.result"),
    id = Number(f.get("match")),
    path = "/admin/partidos/" + id + "/rendimiento";
  const lines: PlayerLine[] = [];
  for (const n of f.getAll("player")) {
    const values = ["kills", "deaths", "assists"].map((k) =>
      String(f.get(k + "-" + n) ?? "").trim(),
    );
    if (values.every((v) => !v)) continue;
    if (values.some((v) => !/^\d{1,3}$/.test(v)))
      back(path, "error", "Completa los tres valores de cada fila utilizada.");
    lines.push({
      playerId: Number(n),
      kills: Number(values[0]),
      deaths: Number(values[1]),
      assists: Number(values[2]),
    });
  }
  try {
    await savePlayerLines(
      getDb(),
      id,
      Number(f.get("version")),
      String(f.get("prior")),
      lines,
      u.id,
    );
  } catch (e) {
    if (e instanceof DomainError) back(path, "error", e.message);
    throw e;
  }
  back(path, "ok", "Estadísticas guardadas.");
}
export default async function Performance({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ ok?: string; error?: string }>;
}) {
  await requirePermission("matches.result");
  const id = Number((await params).id);
  if (!Number.isSafeInteger(id)) notFound();
  const db = getDb();
  const [m] = await db.select().from(matches).where(eq(matches.id, id));
  if (!m?.regAId || !m.regBId || m.status !== "official") notFound();
  const [h] = await latestSheets(db, [id]);
  if (!h) notFound();
  const roster = await sheetRoster(db, m.regAId, m.regBId);
  return (
    <>
      <Link className="link" href="/admin/partidos">
        ← Partidos y reclamaciones
      </Link>
      <h1>Rendimiento individual</h1>
      <Flash {...await searchParams} />
      <p>
        Totales de toda la serie. Deja la fila vacía si el jugador no participó
        o faltan sus datos.
      </p>
      <form className="performance-entry" action={save}>
        <input type="hidden" name="match" value={id} />
        <input type="hidden" name="version" value={h.id} />
        <input type="hidden" name="prior" value={sheetTag(h.playerSheet)} />
        {[m.regAId, m.regBId].map((reg) => (
          <fieldset key={reg}>
            <legend>{roster.find((p) => p.registration === reg)?.club}</legend>
            {roster
              .filter((p) => p.registration === reg)
              .map((p) => {
                const saved = h.playerSheet?.find((x) => x.playerId === p.id);
                return (
                  <div className="performance-line" key={p.id}>
                    <b>{p.nick}</b>
                    <input type="hidden" name="player" value={p.id} />
                    {(
                      [
                        ["kills", "Bajas"],
                        ["deaths", "Muertes"],
                        ["assists", "Asistencias"],
                      ] as const
                    ).map(([k, label]) => (
                      <label key={k}>
                        {label}
                        <input
                          aria-label={p.nick + " " + label}
                          type="number"
                          name={k + "-" + p.id}
                          min={0}
                          max={999}
                          defaultValue={saved?.[k]}
                        />
                      </label>
                    ))}
                  </div>
                );
              })}
          </fieldset>
        ))}
        <button className="cta">Guardar estadísticas</button>
      </form>
    </>
  );
}
