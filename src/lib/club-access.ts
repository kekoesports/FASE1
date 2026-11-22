import { and, eq, gt, isNull, or, sql } from "drizzle-orm";
import { randomBytes } from "node:crypto";
import type { DB } from "@/db";
import {
  clubs,
  clubApplicants,
  clubMembers,
  invites,
  games,
  players,
  users,
} from "@/db/schema";
import { hashPassword } from "./password";
import {foundationDate} from "./foundation-date";
import { DomainError } from "./competition";
type Tx = Parameters<Parameters<DB["transaction"]>[0]>[0];
export async function claimInvite(
  tx: Tx,
  token: string,
  email: string,
  newAccount: boolean,
) {
  const [i] = await tx
    .delete(invites)
    .where(
      and(
        eq(invites.token, token),
        gt(invites.expiresAt, new Date()),
        newAccount
          ? eq(invites.email, email)
          : or(isNull(invites.email), eq(invites.email, email)),
      ),
    )
    .returning();
  if (!i)
    throw new DomainError(
      "INVITE",
      "La invitación ha caducado, ya se usó o pertenece a otro correo.",
    );
  const [scope] = await tx
    .select({ id: clubs.id })
    .from(clubs)
    .innerJoin(games, eq(games.id, i.gameId))
    .where(
      and(
        eq(clubs.id, i.clubId),
        eq(clubs.admission, "approved"),
        eq(games.visible, true),
      ),
    );
  if (!scope)
    throw new DomainError(
      "INVITE",
      "El club o el circuito no admite incorporaciones.",
    );
  return i;
}
export async function attachMember(
  tx: Tx,
  clubId: number,
  gameId: number,
  playerId: number,
  role: "captain" | "player",
) {
  const [m] = await tx
    .insert(clubMembers)
    .values({ clubId, gameId, playerId, role })
    .onConflictDoNothing()
    .returning({ id: clubMembers.id });
  if (!m)
    throw new DomainError("MEMBER", "Ya perteneces a un club de este juego.");
}
type Account = { email: string; nick: string; pw: string; minor: boolean };
type Entry =
  | {
      kind: "club";
      foundedOn: string;
      name: string;
      tag: string;
      game: number;
      application: string;
    }
  | { kind: "invitation"; token: string };
export async function onboard(db: DB, person: Account, entry: Entry) {
  const pass = hashPassword(person.pw);
  return db.transaction(async (tx) => {
    let gameId: number, clubId: number;
    if (entry.kind === "club") {
      if (!foundationDate.safeParse(entry.foundedOn).success) throw new DomainError("DATE","Revisa la fecha de fundación del club.");
      const [g] = await tx
        .select()
        .from(games)
        .where(and(eq(games.id, entry.game), eq(games.visible, true)));
      if (!g) throw new DomainError("GAME", "Juego no disponible.");
      const slug =
        entry.name
          .normalize("NFD")
          .replace(/[\u0300-\u036f]/g, "")
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")
          .slice(0, 46) +
        "-" +
        randomBytes(4).toString("hex");
      const [club] = await tx
        .insert(clubs)
        .values({
          name: entry.name,
          foundedOn: entry.foundedOn,
          tag: entry.tag,
          slug,
          application: entry.application,
          admission: "pending",
        })
        .returning();
      gameId = g.id;
      clubId = club.id;
    } else {
      const i = await claimInvite(tx, entry.token, person.email, true);
      gameId = i.gameId;
      clubId = i.clubId;
    }
    const [user] = await tx
      .insert(users)
      .values({ email: person.email, passwordHash: pass })
      .onConflictDoNothing()
      .returning();
    if (!user)
      throw new DomainError(
        "EMAIL",
        "Ese correo ya tiene cuenta. Entra con ella para aceptar la invitación.",
      );
    await tx.execute(
      sql`select pg_advisory_xact_lock(hashtext(${person.nick}))`,
    );
    const [reserved] = await tx
      .select({ id: clubApplicants.userId })
      .from(clubApplicants)
      .where(eq(clubApplicants.nick, person.nick));
    if (reserved) throw new DomainError("NICK", "Ese nick ya está reservado.");
    if (entry.kind === "club") {
      if (!foundationDate.safeParse(entry.foundedOn).success) throw new DomainError("DATE","Revisa la fecha de fundación del club.");
      const [known] = await tx
        .select({ id: players.id })
        .from(players)
        .where(eq(players.nick, person.nick));
      if (known) throw new DomainError("NICK", "Ese nick ya está en uso.");
      await tx
        .insert(clubApplicants)
        .values({
          clubId,
          userId: user.id,
          gameId,
          nick: person.nick,
          minor: person.minor,
        });
      return user.id;
    }
    const [p] = await tx
      .insert(players)
      .values({
        nick: person.nick,
        mainGameId: gameId,
        userId: user.id,
        isMinor: person.minor,
      })
      .onConflictDoNothing()
      .returning();
    if (!p) throw new DomainError("NICK", "Ese nick ya está en uso.");
    await attachMember(tx, clubId, gameId, p.id, "player");
    return user.id;
  });
}

export async function activateRepresentative(tx: Tx, clubId: number) {
  const [applicant] = await tx
    .delete(clubApplicants)
    .where(eq(clubApplicants.clubId, clubId))
    .returning();
  if (!applicant) return;
  const [p] = await tx
    .insert(players)
    .values({
      userId: applicant.userId,
      nick: applicant.nick,
      mainGameId: applicant.gameId,
      isMinor: applicant.minor,
    })
    .returning();
  await attachMember(tx, clubId, applicant.gameId, p.id, "captain");
}
