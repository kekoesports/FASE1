import { randomUUID } from "node:crypto";
import { and, eq, isNull } from "drizzle-orm";
import { getDb, type DB } from "@/db";
import {
  auditLog,
  creatorProfiles,
  clubs, clubMembers,
  games,
  rules,
  seasons,
  tournaments,
} from "@/db/schema";
import { DomainError } from "./competition";

export async function createOpen(
  db: DB,
  actorId: number,
  data: {
    community?: boolean;
    name: string;
    gameId: number;
    seasonId?: number;
    seasonName: string;
    slots: number;
    format?: string;
    confirmFive?: boolean;
    bestOf: number;
    startsAt: Date;
    registrationClosesAt: Date;
    checkinClosesAt: Date;
    prizes?: string[];
    regulation: string;
    timezone: string;
  },
) {
  if (
    !["single","gsl","groups","champions"].includes(data.format??"single") || (data.format&&data.format!=="single"&&(data.format==="champions"?![16,40].includes(data.slots):data.slots!==4)) ||
    (data.prizes && (data.prizes.length>3 || data.prizes.some(p=>p.length>160))) ||
    !data.name ||
    !data.regulation ||
    data.name.length > 100 ||
    data.regulation.length > 10000 ||
    !Number.isInteger(data.slots) ||
    data.slots < 2 ||
    data.slots > 128 ||
    ![1, 3, 5].includes(data.bestOf) ||
    !(
      new Date() < data.registrationClosesAt &&
      data.registrationClosesAt < data.checkinClosesAt &&
      data.checkinClosesAt <= data.startsAt
    )
  )
    throw new DomainError(
      "INPUT",
      "Revisa el nombre, las plazas y el orden de los tres plazos.",
    );
  try {
    new Intl.DateTimeFormat("es", { timeZone: data.timezone });
  } catch {
    throw new DomainError("ZONE", "Zona horaria desconocida.");
  }
  return db.transaction(async (tx) => {
    if (data.community) {
      const [profile] = await tx
        .select()
        .from(creatorProfiles)
        .where(eq(creatorProfiles.userId, actorId))
        .for("share");
      if (profile?.status !== "approved")
        throw new DomainError("CREATOR", "Se necesita un canal verificado.");
    }
    const [game] = await tx
      .select()
      .from(games)
      .where(and(eq(games.id, data.gameId), eq(games.visible, true)));
    if (!game) throw new DomainError("GAME", "Elige un juego disponible.");
    if (!data.seasonId && !data.seasonName.trim())
      throw new DomainError(
        "SEASON",
        "Escribe el nombre de la nueva temporada.",
      );
    const [season] = data.community
      ? []
      : data.seasonId
        ? await tx
            .select()
            .from(seasons)
            .where(
              and(
                eq(seasons.id, data.seasonId),
                eq(seasons.gameId, game.id),
                isNull(seasons.closedAt),
              ),
            )
            .for("update")
        : await tx
            .insert(seasons)
            .values({
              name: data.seasonName,
              gameId: game.id,
              year: data.startsAt.getUTCFullYear(),
            })
            .returning();
    if (!season && !data.community)
      throw new DomainError(
        "SEASON",
        "Selecciona una temporada abierta del mismo juego.",
      );
    const suffix = randomUUID().slice(0, 8);
    const [rule] = await tx
      .insert(rules)
      .values({
        gameId: game.id,
        version: "1-" + suffix,
          scope:"tournament",
        status: "published",
        effectiveAt: new Date(),
        sections: [{ title: data.name, body: data.regulation }],
      })
      .returning();
    const slug =
      data.name
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/[^a-z0-9]+/g, "-")
        .slice(0, 60) +
      "-" +
      suffix;
    const [t] = await tx
      .insert(tournaments)
      .values({
        name: data.name,
        prizes: data.prizes ?? [],
        slug,
        gameId: game.id,
        seasonId: season?.id ?? null,
        creatorId: data.community ? actorId : null,
        rulesId: rule.id,
        benchLimit:game.benchLimit,
        timezone: data.timezone,
        startsAt: data.startsAt,
        registrationClosesAt: data.registrationClosesAt,
        checkinClosesAt: data.checkinClosesAt,
        slots: data.slots,
        format:data.format??"single",confirmFive:data.confirmFive??false,
        bestOf: data.bestOf,
        status: "registration",
        points: { "1": 100, "2": 70, "3": 45, "5": 20 },
      })
      .returning();
    await tx.insert(auditLog).values({
      actorId,
      action: "tournament_opened",
      entity: "tournament",
      entityId: t.id,
    });
    return t;
  });
}

export async function captainForGame(
  playerId: number,
  clubId: number,
  gameId: number,
) {
  const [membership] = await getDb()
    .select({id:clubMembers.id,clubId:clubMembers.clubId,playerId:clubMembers.playerId,gameId:clubMembers.gameId,role:clubMembers.role})
    .from(clubMembers).innerJoin(clubs,and(eq(clubs.id,clubMembers.clubId),eq(clubs.admission,"approved")))
    .where(
      and(
        eq(clubMembers.playerId, playerId),
        eq(clubMembers.clubId, clubId),
        eq(clubMembers.gameId, gameId),
        eq(clubMembers.role, "captain"),
        isNull(clubMembers.leftAt),
      ),
    );
  return membership;
}
