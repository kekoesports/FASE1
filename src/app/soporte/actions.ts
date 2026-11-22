"use server";
import {proofImage} from "@/lib/proof-image";
import {ticketProofs} from "@/db/schema";
import { and, eq, isNull, sql } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import {
  tickets,
  ticketPosts,
  ticketReceipts,
  clubMembers,
  matches,
  games,
} from "@/db/schema";
import { requireUser, requirePermission } from "@/lib/guard";
import { playerRooms, roomKey } from "@/lib/match-chat";
import { openDispute, DomainError } from "@/lib/competition";
import { isDesk, ticketScope } from "@/lib/support";

const text = z.string().trim().min(2).max(2000);
const create = z.object({
  key: z.uuid(),
  subject: z.string().trim().min(3).max(100),
  body: text,
  category: z.enum(["consulta", "tecnica", "conducta", "resultado"]),
  urgent: z.boolean(),
  match: z.number().int().positive().nullable(),
  room: z.string().nullable(),
});
export async function openTicket(input: z.infer<typeof create>, file?:File|null) {
  const u = await requireUser(),
    v = create.safeParse(input);
  if (!v.success) return { error: "Revisa el asunto y la descripción." };
  let image:string|undefined;
  if(file && file.size){
    try{image=await proofImage(file);}catch{return {error:"Adjunta una imagen PNG, JPEG o WebP válida de hasta 3 MB."};}
  }
  const f = v.data,
    db = getDb(),
    key = u.id + "-" + f.key;
  try {
    return await db.transaction(async (tx) => {
      await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${key}))`);
      const prior = await tx
        .select()
        .from(tickets)
        .where(eq(tickets.requestKey, key));
      if (prior[0]) return { id: prior[0].id };
      if (f.match)
        await tx
          .select({ id: matches.id })
          .from(matches)
          .where(eq(matches.id, f.match))
          .for("update");
      const [room] =
        f.match && u.player
          ? await playerRooms(tx, u.player.id, { match: f.match })
          : [];
      if (f.match && (!room?.ownReg || roomKey(room) !== f.room))
        return {
          error: "El cruce ha cambiado o no perteneces a la convocatoria.",
        };
      if (f.category === "resultado") {
        if (!room || !u.player)
          return { error: "Abre la reclamación desde tu sala de partido." };
        const clubId = room.ownReg === room.regA ? room.clubA : room.clubB;
        const [member] = await tx
          .select()
          .from(clubMembers)
          .where(
            and(
              eq(clubMembers.playerId, u.player.id),
              eq(clubMembers.clubId, clubId),
              eq(clubMembers.role, "captain"),
              isNull(clubMembers.leftAt),
              eq(
                clubMembers.gameId,
                tx
                  .select({ id: games.id })
                  .from(games)
                  .where(eq(games.slug, room.game)),
              ),
            ),
          );
        if (!member)
          return { error: "Solo puede reclamar la capitanía de este equipo." };
        const dispute = await openDispute(tx, {
          matchId: room.id,
          clubId,
          reason: f.body,
        });
        const [record] = await tx
          .update(tickets)
          .set({ owner: u.id, requestKey: key })
          .where(eq(tickets.disputeId, dispute.id))
          .returning();
        if(image)await tx.insert(ticketProofs).values({ticketId:record.id,image});
        return { id: record.id };
      }
      const [t] = await tx
        .insert(tickets)
        .values({
          owner: u.id,
          requestKey: key,
          subject: f.subject,
          category: f.category,
          urgent: f.urgent,
          matchId: f.match,
          regA: room?.regA,
          regB: room?.regB,
        })
        .onConflictDoNothing()
        .returning();
      if (!t) {
        const [saved] = await tx
          .select()
          .from(tickets)
          .where(eq(tickets.requestKey, key));
        return { id: saved.id };
      }
      await tx
        .insert(ticketPosts)
        .values({ ticketId: t.id, author: u.id, writer: "club", body: f.body });
      if(image)await tx.insert(ticketProofs).values({ticketId:t.id,image});
      return { id: t.id };
    });
  } catch (e) {
    if (e instanceof DomainError) return { error: e.message };
    throw e;
  }
}
const update = z.object({
  id: z.number().int().positive(),
  key: z.uuid(),
  op: z.enum(["reply", "note", "take", "close", "reopen"]),
  body: z.string().max(2000),
});
export async function changeTicket(input: z.infer<typeof update>) {
  const u = await requireUser(),
    f = update.parse(input),
    staff = isDesk(u);
  return getDb().transaction(async (tx) => {
    const [t] = await tx
      .select()
      .from(tickets)
      .where(and(eq(tickets.id, f.id), ticketScope(u)))
      .for("update");
    if (!t) return { error: "Expediente inaccesible." };
    const key = u.id + "-" + f.key;
    if (
      (
        await tx
          .select()
          .from(ticketPosts)
          .where(eq(ticketPosts.requestKey, key))
      ).length
    )
      return { id: t.id };
    if (!staff && ["note", "take", "close"].includes(f.op))
      return { error: "Requiere organización." };
    if (t.assigned && staff && t.assigned !== u.id)
      return { error: "Este expediente está asignado a otra persona." };
    if (t.disputeId && ["close", "reopen"].includes(f.op))
      return { error: "La resolución se firma desde arbitraje." };
    if (t.status === "closed" && f.op !== "reopen")
      return { error: "Reabre el expediente para responder." };
    const body = f.body.trim();
    if (["reply", "note"].includes(f.op) && body.length < 2)
      return { error: "Escribe el mensaje." };
    const state =
      f.op === "close"
        ? "closed"
        : f.op === "reopen"
          ? "open"
          : f.op === "note"
            ? t.status
            : f.op === "take"
              ? "assigned"
              : staff
                ? "waiting"
                : "open";
    await tx
      .update(tickets)
      .set({
        status: state,
        assigned: staff ? u.id : t.assigned,
        updatedAt: new Date(),
      })
      .where(eq(tickets.id, t.id));
    await tx
      .insert(ticketPosts)
      .values({
        ticketId: t.id,
        author: u.id,
        requestKey: key,
        writer: staff ? "organización" : "club",
        internal: f.op === "note" || f.op === "take",
        body:
          (
            {
              close: "Expediente resuelto.",
              reopen: "Expediente reabierto.",
              take: "Asignado a organización.",
            } as Record<string, string>
          )[f.op] ?? body,
      });
    return { id: t.id };
  });
}
export async function claimAlert(post: number) {
  const u = await requireUser();
  if (!Number.isSafeInteger(post) || post < 1) return false;
  const db = getDb();
  const [p] = await db
    .select({ id: ticketPosts.id })
    .from(ticketPosts)
    .innerJoin(tickets, eq(tickets.id, ticketPosts.ticketId))
    .where(
      and(
        eq(ticketPosts.id, post),
        eq(ticketPosts.internal, false),
        ticketScope(u),
        eq(ticketPosts.writer, isDesk(u) ? "club" : "organización"),
      ),
    );
  if (!p) return false;
  return (
    (
      await db
        .insert(ticketReceipts)
        .values({ account: u.id, post })
        .onConflictDoNothing()
        .returning()
    ).length === 1
  );
}
