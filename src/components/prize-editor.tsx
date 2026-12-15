import { eq, and } from "drizzle-orm";
import { getDb } from "@/db";
import { tournaments, creatorProfiles, registrations } from "@/db/schema";
import { requireUser, back } from "@/lib/guard";
import { can } from "@/lib/permissions";
async function change(f: FormData) {
  "use server";
  const u = await requireUser(),
    path = can(u.role, "tournaments.edit") ? "/admin/torneos?juego="+Number(f.get("gameId")) : "/creadores",
    id = Number(f.get("id")),
    prizes = ["gold", "silver", "bronze"].map((k) =>
      String(f.get(k) ?? "").trim(),
    );
  if (prizes.some((x) => x.length > 160))
    back(path, "error", "Cada premio admite hasta 160 caracteres.");
  const saved = await getDb().transaction(async (tx) => {
    const [t] = await tx
      .select()
      .from(tournaments)
      .where(eq(tournaments.id, id))
      .for("update");
    if (!t || !["registration", "draft"].includes(t.status)) return false;
    if (
      !can(u.role, "tournaments.edit") &&
      (t.creatorId !== u.id ||
        !(
          await tx
            .select()
            .from(creatorProfiles)
            .where(
              and(
                eq(creatorProfiles.userId, u.id),
                eq(creatorProfiles.status, "approved"),
              ),
            )
        ).length)
    )
      return false;
    if (
      (
        await tx
          .select({ id: registrations.id })
          .from(registrations)
          .where(eq(registrations.tournamentId, id))
          .limit(1)
      ).length
    )
      return false;
    await tx.update(tournaments).set({ prizes }).where(eq(tournaments.id, id));
    return true;
  });
  back(
    path,
    saved ? "ok" : "error",
    saved
      ? "Premios publicados."
      : "Los premios se fijan antes de la primera inscripción.",
  );
}
export function PrizeEditor({ id, prizes, gameId }: { id: number; prizes: string[]; gameId?:number }) {
  return (
    <details>
      <summary>Editar premios de la edición</summary>
      <form className="op-form" action={change}>
        {gameId && <input type="hidden" name="gameId" value={gameId}/>}
        <input type="hidden" name="id" value={id} />
        {["gold", "silver", "bronze"].map((k, i) => (
          <label key={k}>
            {i + 1}.º puesto
            <input name={k} maxLength={160} defaultValue={prizes[i]} />
          </label>
        ))}
        <button className="cta">Guardar premios</button>
      </form>
    </details>
  );
}
