import { and, eq, isNull } from "drizzle-orm";
import type { DB } from "@/db";
import { auditLog, clubAgreements, clubMembers, clubs, players } from "@/db/schema";
import { mesaPolicy } from "./mesa-policy";

type Tx = Parameters<Parameters<DB["transaction"]>[0]>[0];

function adultCaptain(db: DB | Tx, userId: number, slug: string) {
  return db.select({ clubId: clubs.id }).from(clubMembers)
    .innerJoin(clubs, eq(clubs.id, clubMembers.clubId)).innerJoin(players, eq(players.id, clubMembers.playerId))
    .where(and(eq(clubs.slug, slug), eq(clubs.admission, "approved"), eq(players.userId, userId), eq(players.isMinor, false),
      eq(clubMembers.role, "captain"), isNull(clubMembers.leftAt))).limit(1);
}

export async function canRepresentClub(db: DB, userId: number, slug: string) {
  return (await adultCaptain(db, userId, slug)).length === 1;
}

export async function currentAgreement(db: DB | Tx, clubId: number) {
  const [row] = await db.select({ id: clubAgreements.id, signedAt: clubAgreements.signedAt })
    .from(clubAgreements).where(and(eq(clubAgreements.clubId, clubId), eq(clubAgreements.documentHash, mesaPolicy.sha256)));
  return row;
}

export async function signAgreement(db: DB, userId: number, slug: string, name: string, fingerprint: string, consent: boolean) {
  if (!consent || fingerprint !== mesaPolicy.sha256 || name.trim().length < 3 || name.trim().length > 120)
    throw new Error("Revisa el nombre, la versión y la declaración de aceptación.");
  return db.transaction(async tx => {
    const [member] = await adultCaptain(tx, userId, slug).for("share");
    if (!member) throw new Error("Debe firmar una capitanía adulta y activa del club con autorización para representarlo.");
    const [signed] = await tx.insert(clubAgreements).values({
      clubId: member.clubId, signerId: userId, signerName: name.trim(), documentHash: mesaPolicy.sha256,
      version: mesaPolicy.version, declaration: mesaPolicy.declaration,
    }).onConflictDoNothing().returning({ id: clubAgreements.id });
    if (signed) await tx.insert(auditLog).values({ actorId: userId, entity: "club", entityId: member.clubId,
      action: "club_agreement_signed", data: { receipt: signed.id, version: mesaPolicy.version, sha256: mesaPolicy.sha256 } });
    return Boolean(signed);
  });
}

