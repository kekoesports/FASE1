import { eq, desc, and } from "drizzle-orm";
import { getDb } from "@/db";
import { redemptionFiles, redemptions, rewards, users } from "@/db/schema";
import { back, requirePermission } from "@/lib/guard";
import { Flash } from "@/components/flash";
const path = "/admin/recompensas";
async function handle(f: FormData) {
  "use server";
  await requirePermission("users.manage");
  const op = f.get("op"),
    db = getDb();
  if (op === "attach") {
    const file = f.get("file");
    if (!(file instanceof File) || !file.size || file.size > 3 * 1024 * 1024 || !/^[a-z0-9][a-z0-9_.-]{0,90}\.zip$/i.test(file.name))
      back(path, "error", "Elige un ZIP de hasta 3 MB con un nombre sencillo.");
    const bytes = Buffer.from(await file.arrayBuffer());
    if (bytes.length < 22 || bytes.readUInt32LE(0) !== 0x04034b50)
      back(path, "error", "El archivo debe ser un ZIP.");
    const attached = await db.transaction(async tx => {
      const id = Number(f.get("id"));
      const [claim] = await tx.select({id: redemptions.id}).from(redemptions)
        .where(and(eq(redemptions.id,id),eq(redemptions.status,"delivered"))).for("update");
      if (!claim) return false;
      const data = { filename:file.name, body:bytes.toString("base64") };
      await tx.insert(redemptionFiles).values({redemptionId:id,...data})
        .onConflictDoUpdate({target:redemptionFiles.redemptionId,set:data});
      return true;
    });
    back(path, attached ? "ok" : "error", attached ? "Archivo disponible en Mis recompensas." : "Confirma primero la entrega del canje.");
  }
  if (op === "new") {
    const title = String(f.get("title") ?? "").trim(),
      cost = Number(f.get("cost")),
      stock = Number(f.get("stock")),
      audience = String(f.get("audience"));
    if (
      title.length < 3 ||
      title.length > 100 ||
      ![cost, stock].every(
        (n) => Number.isInteger(n) && n >= 1 && n <= 100000,
      ) ||
      !["club", "player"].includes(audience)
    )
      back(path, "error", "Revisa el nombre, coste y existencias.");
    await db.insert(rewards).values({ title, audience, cost, stock });
  } else if (op === "hide") {
    await db
      .update(rewards)
      .set({ active: false })
      .where(eq(rewards.id, Number(f.get("id"))));
  } else if (op === "delivered" || op === "cancelled") {
    await db.transaction(async (tx) => {
      const [r] = await tx
        .update(redemptions)
        .set({ status: op })
        .where(
          and(
            eq(redemptions.id, Number(f.get("id"))),
            eq(redemptions.status, "pending"),
          ),
        )
        .returning();
      if (r && op === "cancelled") {
        const [item] = await tx
          .select()
          .from(rewards)
          .where(eq(rewards.id, r.rewardId))
          .for("update");
        await tx
          .update(rewards)
          .set({ stock: item.stock + 1 })
          .where(eq(rewards.id, item.id));
      }
    });
  }
  back(path, "ok", "Catálogo actualizado.");
}
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ ok?: string; error?: string }>;
}) {
  await requirePermission("users.manage");
  const db = getDb(),
    [items, claims] = await Promise.all([
      db.select().from(rewards).where(eq(rewards.active, true)),
      db
        .select({ filename: redemptionFiles.filename, r: redemptions, title: rewards.title, email: users.email })
        .from(redemptions)
                .leftJoin(redemptionFiles, eq(redemptionFiles.redemptionId, redemptions.id))
        .innerJoin(rewards, eq(rewards.id, redemptions.rewardId))
        .innerJoin(users, eq(users.id, redemptions.account))
        .orderBy(desc(redemptions.id)),
    ]);
  return (
    <>
      <h1>Canjes y recompensas</h1>
      <Flash {...await searchParams} />
      <section className="crm-sheet">
        <h2>Alta de recompensa</h2>
        <form action={handle} className="op-form">
          <label>
            Recompensa
            <input name="title" required maxLength={100} />
          </label>
          <label>
            Destinatario
            <select name="audience">
              <option value="player">Jugador</option>
              <option value="club">Club</option>
            </select>
          </label>
          <label>
            Coste en Kekos
            <input required name="cost" type="number" min="1" />
          </label>
          <label>
            Unidades disponibles
            <input required name="stock" type="number" min="1" />
          </label>
          <button className="cta" name="op" value="new">
            Añadir al catálogo
          </button>
        </form>
        {items.map((i) => (
          <form key={i.id} action={handle}>
            <input type="hidden" name="id" value={i.id} />
            {i.title} · {i.stock} disponibles ·{" "}
            <button className="link" name="op" value="hide">
              Retirar del catálogo
            </button>
          </form>
        ))}
      </section>
      <section className="crm-sheet">
        <h2>Entregas</h2>
        {!claims.length && <p>Sin solicitudes.</p>}
        {claims.map(({ r, title, email, filename }) => (
          <form key={r.id} action={handle}>
            <input type="hidden" name="id" value={r.id} />
            <strong>{title}</strong> · {email} · {r.wallet} · {r.cost} Kekos{" "}
            {r.status === "pending" ? (
              <>
                <button name="op" value="delivered">
                  Confirmar entrega
                </button>{" "}
                ·{" "}
                <button name="op" value="cancelled">
                  Cancelar y devolver saldo
                </button>
              </>
            ) : r.status === "delivered" ? (
              <div>
                <p>Entregado{filename && " · " + filename}</p>
                <label>Archivo para este canje (ZIP, hasta 3 MB)
                  <input required type="file" name="file" accept=".zip,application/zip" />
                </label>
                <button name="op" value="attach">{filename ? "Sustituir archivo" : "Adjuntar archivo"}</button>
              </div>
            ) : (
              "Cancelado"
            )}
          </form>
        ))}
      </section>
    </>
  );
}

export const metadata={title:"Canjes · Panel"};
