import sharp from "sharp";
import { and, eq, count } from "drizzle-orm";
import { getDb } from "@/db";
import { matches, matchShots } from "@/db/schema";
import { roomAccess } from "@/lib/room-access";
import { playerRooms, roomKey, type Room } from "@/lib/match-chat";
import { back } from "@/lib/guard";
import { Flash } from "@/components/flash";
async function upload(f: FormData) {
  "use server";
  const access = await roomAccess(),
    id = Number(f.get("match")),
    key = String(f.get("room")),
    file = f.get("image"),
    caption = String(f.get("caption") ?? "").trim(),
    path = "/cuenta/partidos/" + id;
  if (!access || !Number.isSafeInteger(id)) throw new Error("Acceso denegado");
  if (
    !(file instanceof File) ||
    !file.size ||
    file.size > 3 * 1024 * 1024 ||
    !caption ||
    caption.length > 100
  )
    back(path, "error", "Elige una captura de hasta 3 MB y añade un título.");
  const db = getDb();
  if (!(await playerRooms(db, access.actor, { match: id })).length)
    throw new Error("Acceso denegado");
  let image: string;
  try {
    const decoder = sharp(Buffer.from(await file.arrayBuffer()), {
      limitInputPixels: 18000000,
      failOn: "warning",
    });
    const meta = await decoder.metadata();
    if (
      !["png", "jpeg", "webp"].includes(meta.format ?? "") ||
      (meta.pages ?? 1) > 1
    )
      throw Error();
    image = (
      await decoder
        .rotate()
        .resize({
          width: 1920,
          height: 1920,
          fit: "inside",
          withoutEnlargement: true,
        })
        .webp({ quality: 85 })
        .toBuffer()
    ).toString("base64");
  } catch {
    back(
      path,
      "error",
      "La captura debe ser una imagen PNG, JPEG o WebP válida.",
    );
  }
  await db.transaction(async (tx) => {
    await tx
      .select({ id: matches.id })
      .from(matches)
      .where(eq(matches.id, id))
      .for("update");
    const [r] = await playerRooms(tx, access.actor, { match: id });
    if (!r || key !== roomKey(r)) throw new Error("Sala desactualizada.");
    const [n] = await tx
      .select({ n: count() })
      .from(matchShots)
      .where(
        and(
          eq(matchShots.matchId, id),
          eq(matchShots.regA, r.regA),
          eq(matchShots.regB, r.regB),
          eq(matchShots.uploader, access.userId),
        ),
      );
    if (n.n >= 5)
      back(path, "error", "Ya has subido cinco capturas a este cruce.");
    await tx
      .insert(matchShots)
      .values({
        matchId: id,
        regA: r.regA,
        regB: r.regB,
        uploader: access.userId,
        caption,
        image,
      });
  });
  back(path, "ok", "Captura guardada.");
}
export async function RoomEvidence({
  room,
  notice,
}: {
  room: Room;
  notice: { ok?: string; error?: string };
}) {
  const shots = await getDb()
    .select({ id: matchShots.id, caption: matchShots.caption })
    .from(matchShots)
    .where(
      and(
        eq(matchShots.matchId, room.id),
        eq(matchShots.regA, room.regA),
        eq(matchShots.regB, room.regB),
      ),
    )
    .orderBy(matchShots.id);
  return (
    <section className="hub-panel">
      <p className="overline">Acta del partido</p>
      <h2>Capturas del cruce</h2>
      <p>Las pueden consultar los equipos convocados y organización.</p>
      <Flash {...notice} />
      <ul className="proof-grid">
        {shots.map((s) => (
          <li key={s.id}>
            <a href={"/api/capturas/" + s.id} target="_blank" rel="noreferrer">
              <img
                loading="lazy"
                src={"/api/capturas/" + s.id}
                alt={s.caption}
              />
              {s.caption} ↗
            </a>
          </li>
        ))}
      </ul>
      <form action={upload} className="op-form">
        <input type="hidden" name="match" value={room.id} />
        <input type="hidden" name="room" value={roomKey(room)} />
        <label>
          Título de la captura
          <input name="caption" required maxLength={100} />
        </label>
        <label>
          Imagen del partido (hasta 3 MB)
          <input
            type="file"
            name="image"
            accept="image/png,image/jpeg,image/webp"
            required
          />
        </label>
        <button className="cta">Subir captura</button>
      </form>
    </section>
  );
}
