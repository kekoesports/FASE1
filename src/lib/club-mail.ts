import { and, asc, eq, isNull, sql } from "drizzle-orm";
import type { DB } from "@/db";
import {
  clubApplications,
  vacancies,
  clubApplicants,
  clubs,
  clubMembers,
  players,
  users,
} from "@/db/schema";
export async function deliverClubMail(db: DB) {
  if (
    !process.env.RESEND_API_KEY ||
    !process.env.CLUB_MAIL_FROM ||
    db.$kind === "pglite"
  )
    return 0;
  const rows = await db
    .select({ id: clubApplications.id })
    .from(clubApplications)
    .where(eq(clubApplications.state, "pending"))
    .orderBy(asc(clubApplications.created))
    .limit(20);
  let sent = 0;
  for (const row of rows) {
    try {
      await db.transaction(async (tx) => {
        const [item] = await tx
          .select()
          .from(clubApplications)
          .where(
            and(
              eq(clubApplications.id, row.id),
              eq(clubApplications.state, "pending"),
            ),
          )
          .for("update", { skipLocked: true });
        if (!item) return;
        const [club] = await tx
          .select()
          .from(clubs)
          .where(eq(clubs.id, item.clubId));
        if (club.admission !== "approved") return;
        const [owner] = await tx
          .select({ email: users.email })
          .from(clubApplicants)
          .innerJoin(users, eq(users.id, clubApplicants.userId))
          .where(eq(clubApplicants.clubId, item.clubId));
        const [captain] = owner
          ? []
          : await tx
              .select({ email: users.email })
              .from(clubMembers)
              .innerJoin(players, eq(players.id, clubMembers.playerId))
              .innerJoin(users, eq(users.id, players.userId))
              .where(
                and(
                  eq(clubMembers.clubId, item.clubId),
                  eq(clubMembers.role, "captain"),
                  isNull(clubMembers.leftAt),
                ),
              )
              .orderBy(clubMembers.id)
              .limit(1);
        const to = owner?.email ?? captain?.email;
        if (!to) return;
        const [vacancy]=item.vacancyId ? await tx.select({title:vacancies.title}).from(vacancies).where(eq(vacancies.id,item.vacancyId)) : [];
        const res = await fetch("https://api.resend.com/emails", {
          method: "POST",
          signal: AbortSignal.timeout(8000),
          headers: {
            Authorization: "Bearer " + process.env.RESEND_API_KEY,
            "Content-Type": "application/json",
            "Idempotency-Key": "fase1-club-contact-" + item.id,
          },
          body: JSON.stringify({
            from: process.env.CLUB_MAIL_FROM,
            to: [to],
            reply_to: item.email,
            subject: "FASE1 · Nueva solicitud para " + club.name,
            text:
              item.name +
              " quiere contactar con " +
              club.name + (vacancy ? " por la vacante «"+vacancy.title+"»" : "") +
              ".\n\n" +
              item.message +
              "\n\nResponder a " +
              item.email,
          }),
        });
        if (!res.ok) throw Error("Correo pendiente · HTTP " + res.status);
        await tx
          .update(clubApplications)
          .set({ state: "sent" })
          .where(eq(clubApplications.id, item.id));
        sent++;
      });
    } catch {
      continue;
    }
  }
  return sent;
}
