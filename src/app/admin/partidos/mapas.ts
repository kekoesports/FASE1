"use server";
import { getDb } from "@/db";
import { requirePermission, back } from "@/lib/guard";
import { recordMaps, type PlayedMap } from "@/lib/map-sheets";
import { DomainError } from "@/lib/competition";
export async function saveMapSheet(f: FormData) {
  const u = await requirePermission("matches.result");
  const maps = f
    .getAll("map")
    .map((name, i) => ({
      ...(f.getAll("roundsA")[i] || f.getAll("roundsB")[i] ? {
        rounds: ["roundsA", "roundsB"].map(key => {
          const raw = String(f.getAll(key)[i] ?? "").trim();
          return /^\d{1,3}$/.test(raw) ? Number(raw) : NaN;
        }),
      } : {}),
      name: String(name).trim(),
      pick: String(f.getAll("pick")[i]),
      winner: String(f.getAll("winner")[i]),
    })) as PlayedMap[];
  try {
    await recordMaps(
      getDb(),
      Number(f.get("match")),
      Number(f.get("version")),
      u.id,
      maps,
    );
  } catch (e) {
    if (e instanceof DomainError) back("/admin/partidos", "error", e.message);
    throw e;
  }
  back("/admin/partidos", "ok", "Acta de mapas guardada.");
}
