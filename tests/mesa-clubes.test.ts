import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { eq } from "drizzle-orm";
import { beforeAll, expect, it } from "vitest";
import type { DB } from "@/db";
import { auditLog, clubAgreements, games, players, users } from "@/db/schema";
import { canRepresentClub, signAgreement } from "@/lib/club-agreement";
import { mesaPolicy } from "@/lib/mesa-policy";
import { freshDb } from "./helpers";

let db: DB;
let captainId: number;
const club = "atalaya-esports";
const sign = (slug = club, hash: string = mesaPolicy.sha256, consent = true) =>
  signAgreement(db, captainId, slug, "Representante de prueba", hash, consent);

beforeAll(async () => {
  db = await freshDb();
  const [captain] = await db.select().from(users).where(eq(users.email, "vega@fase1.test"));
  captainId = captain.id;
});

it("vincula la firma con el PDF exacto que se publica", () => {
  const bytes = readFileSync("public" + mesaPolicy.path);
  expect(createHash("sha256").update(bytes).digest("hex")).toBe(mesaPolicy.sha256);
});

it("exige consentimiento, versión actual y representación por una capitanía adulta del propio club", async () => {
  await expect(sign(club, mesaPolicy.sha256, false)).rejects.toThrow();
  await expect(sign(club, "versión antigua")).rejects.toThrow();
  await expect(sign("cierzo-gaming")).rejects.toThrow();
  await db.update(players).set({isMinor:true}).where(eq(players.userId,captainId));
  try {
    expect(await canRepresentClub(db,captainId,club)).toBe(false);
    await expect(sign()).rejects.toThrow();
  } finally {
    await db.update(players).set({isMinor:false}).where(eq(players.userId,captainId));
  }
});

it("genera un justificante y una anotación de auditoría ante dos confirmaciones simultáneas", async () => {
  expect((await Promise.all([sign(), sign()])).sort()).toEqual([false, true]);
  const receipts = await db.select().from(clubAgreements);
  expect(receipts).toHaveLength(1);
  expect(receipts[0]).toMatchObject({signerId:captainId,documentHash:mesaPolicy.sha256,declaration:mesaPolicy.declaration});
  expect(await db.select().from(auditLog).where(eq(auditLog.action,"club_agreement_signed"))).toHaveLength(1);
});

it("conserva el límite de dos suplentes del circuito CS2", async () => {
  const [cs2] = await db.select().from(games).where(eq(games.slug,"counter-strike-2"));
  expect(cs2.benchLimit).toBe(2);
  await expect(db.update(games).set({benchLimit:3}).where(eq(games.id,cs2.id))).rejects.toThrow();
});

