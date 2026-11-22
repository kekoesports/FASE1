import { and, eq, inArray, sql } from "drizzle-orm";
import type { DB } from "../src/db";
import * as s from "../src/db/schema";
import {
  checkIn,
  freezeRosters,
  generateBracket,
  openDispute,
  publishStandings,
  registerClub,
  reportResult,
  startMatch,
} from "../src/lib/competition";
import {
  latestSheets,
  recordMaps,
  type PlayedMap,
} from "../src/lib/map-sheets";
import { savePlayerLines, sheetRoster, sheetTag } from "../src/lib/player-lines";
import { dispatchOutbox } from "../src/lib/notifications";
import { previewPassword, previewRoles } from "../src/lib/creator-demo";
import { hashPassword } from "../src/lib/password";
import { randomBytes } from "node:crypto";

type Tx = Parameters<Parameters<DB["transaction"]>[0]>[0];
type Club = typeof s.clubs.$inferSelect;
const day = 86400000;
const circuits = [
  {
    game: "valorant",
    title: "Copa Umbral",
    slug: "umbral",
    sponsor: "ClipHub",
    winner: "oxygen-gaming",
    maps: ["Ascent", "Haven", "Bind"],
    names: ["Bruma", "Duna", "Lince", "Chispa", "Nacar", "Faro"],
  },
  {
    game: "league-of-legends",
    title: "Copa del Estrecho",
    slug: "estrecho",
    sponsor: "SOCIALPRO",
    winner: "melilla-titans",
    maps: [],
    names: ["Junco", "Delta", "Brezo", "Lumbre", "Quilla", "Senda"],
  },
  {
    game: "counter-strike-2",
    title: "Masters del Puerto",
    slug: "puerto",
    sponsor: "Ayuntamiento de Melilla",
    winner: "atlas-five",
    maps: ["Mirage", "Nuke", "Ancient"],
    names: [],
  },
];
type Circuit = (typeof circuits)[number];

async function makeSquad(
  tx: Tx,
  c: Club,
  g: number,
  circuit: Circuit,
  hash: string,
) {
  if (!circuit.names.length) return;
  let userId: number | undefined;
  if (c.slug === circuit.winner) {
    const profile =
      circuit.game === "valorant"
        ? previewRoles.capitanValorant
        : previewRoles.capitanLol;
    const [u] = await tx
      .insert(s.users)
      .values({ email: profile.email, passwordHash: hash })
      .returning();
    userId = u.id;
  }
  const squad = await tx
    .insert(s.players)
    .values(
      circuit.names.map((nick, i) => ({
        nick: c.tag + "_" + nick,
        mainGameId: g,
        userId: i === 0 ? userId : undefined,
      })),
    )
    .returning();
  await tx
    .insert(s.clubMembers)
    .values(
      squad.map((p, i) => ({
        clubId: c.id,
        playerId: p.id,
        gameId: g,
        role: i === 0 ? ("captain" as const) : ("player" as const),
      })),
    );
}

async function buildCircuit(
  tx: Tx,
  circuit: Circuit,
  teams: Club[],
  org: number,
  now: number,
  hash: string,
) {
  const [game] = await tx
    .select()
    .from(s.games)
    .where(eq(s.games.slug, circuit.game));
  for (const team of teams) await makeSquad(tx, team, game.id, circuit, hash);
  const [season] = await tx
    .insert(s.seasons)
    .values({
      gameId: game.id,
      name: "Liga de Clubes · Apertura",
      year: new Date(now).getFullYear(),
      finalsAt: new Date(now + 45 * day),
    })
    .returning();
  const [rule] = await tx
    .insert(s.rules)
    .values({
      gameId: game.id,
      version: "Apertura 1.0",
      effectiveAt: new Date(now - 14 * day),
      status: "published",
      sections: [
        {
          title: "Admisión y convocatoria",
          body: "Cada club admitido presenta cinco titulares. Las invitaciones a la plantilla se envían desde Mi equipo. Al cerrar la inscripción queda fijada la convocatoria.",
        },
        {
          title: "Sistema de juego",
          body: circuit.maps.length
            ? "Eliminación directa al mejor de tres mapas. El acta recoge la elección de cada equipo y el mapa decisivo."
            : "Eliminación directa al mejor de tres partidas en la Grieta del Invocador. Gana la serie el primer equipo en sumar dos victorias.",
        },
        {
          title: "Check-in y sala de partido",
          body: "El capitán confirma asistencia antes del cierre. Con ambos rivales asignados, los jugadores convocados acceden a su sala desde el cuadro.",
        },
        {
          title: "Resultados y puntos",
          body: "Los capitanes comunican el marcador. Si discrepan, interviene organización. La primera plaza suma 100 puntos, la segunda 65 y las semifinales 35.",
        },
      ],
    })
    .returning();
  const edition = (slug: string, name: string, days: number, slots: number) =>
    tx
      .insert(s.tournaments)
      .values({
        gameId: game.id,
        seasonId: season.id,
        rulesId: rule.id,
        name,
        slug,
        points: { "1": 100, "2": 65, "3": 35 },
        slots,
        bestOf: 3,
        status: "registration",
        startsAt: new Date(now + days * day),
        registrationClosesAt: new Date(now + (days - 1) * day),
        checkinClosesAt: new Date(now + days * day - 15 * 60000),
      })
      .returning();
  const [past] = await edition(
    circuit.slug + "-apertura",
    circuit.title + " · Apertura",
    -6,
    4,
  );
  const [next] = await edition(
    circuit.slug + "-open",
    circuit.title + " · Open",
    9,
    8,
  );
  const [active] = await edition(
    circuit.slug + "-jornada",
    circuit.title + " · Jornada 2",
    circuit.game === "counter-strike-2" ? 0.6 : 0,
    4,
  );
  const clubFor = new Map<number, Club>();
  for (const t of [past, next, active]) {
    // El campeón de la edición queda libre para probar la inscripción en el siguiente Open.
    const entrants =
      t.id === next.id
        ? teams.filter((c) => c.slug !== circuit.winner).slice(0, 2)
        : teams;
    for (const team of entrants) {
      const reg = await registerClub(tx, {
        tournamentId: t.id,
        clubId: team.id,
        now: new Date(+t.registrationClosesAt - day),
      });
      clubFor.set(reg.id, team);
    }
    if (t.id === next.id) continue;
    await freezeRosters(tx, t.id, t.registrationClosesAt);
    const rows = await tx
      .select()
      .from(s.registrations)
      .where(eq(s.registrations.tournamentId, t.id));
    const checkinExample =
      t.id === active.id && circuit.game === "counter-strike-2";
    for (const row of rows) {
      if (checkinExample && clubFor.get(row.id)?.slug === "korvax") continue;
      await checkIn(tx, {
        registrationId: row.id,
        at: new Date(+t.checkinClosesAt - 60000),
      });
    }
    if (checkinExample) continue;
    await generateBracket(tx, t.id, {at:new Date(t.checkinClosesAt.getTime()+1)});
    for (const round of [1, 2]) {
      const matches = await tx
        .select()
        .from(s.matches)
        .where(
          and(eq(s.matches.tournamentId, t.id), eq(s.matches.round, round)),
        )
        .orderBy(s.matches.position);
      for (const m of matches) {
        if (!m.regAId || !m.regBId) continue;
        const a = clubFor.get(m.regAId)!,
          b = clubFor.get(m.regBId)!;
        if (t.id === active.id && round === 1 && m.position === 1) {
          if (circuit.game === "league-of-legends") {
            await startMatch(tx, m.id);
            await reportResult(tx, {
              matchId: m.id,
              clubId: a.id,
              scoreA: 2,
              scoreB: 1,
            });
            await openDispute(tx, {
              matchId: m.id,
              clubId: b.id,
              reason:
                "El capitán solicita revisar el orden de las dos últimas partidas.",
              evidence: ["Acta de jornada de demostración"],
            });
          }
          continue;
        }
        if (t.id === active.id && round === 2) continue;
        const winA = a.slug === circuit.winner || b.slug !== circuit.winner;
        const loserScore = round === 2 || m.position === 1 ? 1 : 0,
          scoreA = winA ? 2 : loserScore,
          scoreB = winA ? loserScore : 2;
        for (const c of [a, b])
          await reportResult(tx, {
            matchId: m.id,
            clubId: c.id,
            scoreA,
            scoreB,
          });
        if (circuit.maps.length) {
          const [act] = await latestSheets(tx, [m.id]);
          const winner = winA ? "A" : "B";
          const sheet: PlayedMap[] = circuit.maps
            .slice(0, scoreA + scoreB)
            .map((name, i) => ({
              name,
              pick: i === 0 ? "A" : i === 1 ? "B" : "decider",
              winner: i === 1 && loserScore === 1 ? (winA ? "B" : "A") : winner,
            }));
          await recordMaps(tx, m.id, act.id, org, sheet);
        }
      }
    }
  }
  await publishStandings(tx, season.id, org);
  for (const placement of [
    game.slug,
    ...[past, next, active].map((t) => game.slug + "/" + t.slug),
  ]) {
    await tx
      .insert(s.sponsors)
      .values({
        name: circuit.sponsor,
        url: "/contacto#marcas",
        tier: "principal",
        placement,
      });
  }
  const champion = teams.find((c) => c.slug === circuit.winner)!;
  await tx
    .insert(s.news)
    .values({
      slug: circuit.slug + "-campeon",
      title: champion.name + " conquista " + circuit.title,
      excerpt:
        "El título de apertura deja los primeros puntos de la liga en manos de " +
        champion.name +
        ".",
      body:
        "La final de " +
        game.name +
        " se decidió en " +
        (circuit.maps.length ? "el tercer mapa" : "la tercera partida") +
        ". " +
        champion.name +
        " se lleva el trofeo y 100 puntos. El cuadro de la edición conserva las semifinales y el acta oficial de la final.\n\nLa siguiente cita es " +
        next.name +
        ". Los clubes admitidos pueden presentar su convocatoria desde la ficha del torneo.",
      gameId: game.id,
      status: "published",
      authorId: org,
      publishAt: new Date(now - 2 * day + game.id * 3600000),
    });
}

export async function seedCircuitShowcase(db: DB) {
  await db.transaction(async (tx) => {
    const marker = "demo_circuitos_apertura_v1";
    await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${marker}))`);
    if (
      (
        await tx
          .select({ id: s.auditLog.id })
          .from(s.auditLog)
          .where(eq(s.auditLog.action, marker))
          .limit(1)
      ).length
    )
      return;
    const ordered = ["korvax", "melilla-titans", "oxygen-gaming", "atlas-five"];
    const rows = await tx
      .select()
      .from(s.clubs)
      .where(inArray(s.clubs.slug, ordered));
    const teams = ordered.map((slug) => {
      const c = rows.find((r) => r.slug === slug);
      if (!c) throw Error("Falta el club de la demo " + slug);
      return c;
    });
    const [org] = await tx
      .select()
      .from(s.users)
      .where(eq(s.users.email, previewRoles.organizacion.email));
    const now = Date.now(),
      hash = hashPassword(previewPassword);
    for (const circuit of circuits)
      await buildCircuit(tx, circuit, teams, org.id, now, hash);
    const [val] = await tx
      .select()
      .from(s.games)
      .where(eq(s.games.slug, "valorant"));
    const [cs] = await tx
      .select()
      .from(s.games)
      .where(eq(s.games.slug, "counter-strike-2"));
    const [candidate] = await tx
      .insert(s.users)
      .values({ email: "club@cantera.test", passwordHash: hash })
      .returning();
    const [club] = await tx
      .insert(s.clubs)
      .values({
        slug: "cantera-del-sur",
        name: "Cantera del Sur",
        tag: "CDS",
        admission: "pending",
        application:
          "Plantilla de cinco jugadores de VALORANT. Solicitamos acceso al próximo Open.",
      })
      .returning();
    await tx
      .insert(s.clubApplicants)
      .values({
        clubId: club.id,
        userId: candidate.id,
        gameId: val.id,
        nick: "CDS_Marea",
      });
    const [member] = await tx
      .select()
      .from(s.players)
      .where(eq(s.players.nick, "OXY_Bruma"));
    await tx
      .insert(s.creatorProfiles)
      .values({
        userId: member.userId!,
        channel: "https://bruma.example.test",
        followers: 4800,
        proposal:
          "Copa de academia para cuatro clubes de VALORANT, con final comentada.",
        status: "pending",
      });
    await tx
      .insert(s.partnerInquiries)
      .values({
        brand: "Estudio Prisma · ejemplo",
        email: "campanas@prisma.example.test",
        proposal:
          "Nos gustaría patrocinar las retransmisiones de la próxima jornada de VALORANT. Proponemos una pieza de vídeo por semifinal y presencia en la landing.",
      });
    await tx
      .insert(s.news)
      .values({
        slug: "previa-de-la-jornada",
        title: "La previa de la segunda jornada",
        excerpt: "Agenda y cruces de las semifinales.",
        body: "Borrador editorial de organización para preparar la cobertura del fin de semana.",
        gameId: val.id,
        authorId: org.id,
        status: "draft",
      });
    await tx
      .insert(s.invites)
      .values({
        clubId: teams[0].id,
        gameId: cs.id,
        email: "fichaje@korvax.example.test",
        token: randomBytes(16).toString("hex"),
        expiresAt: new Date(now + 7 * day),
      });
    await tx
      .insert(s.auditLog)
      .values({ action: marker, entity: "demo", actorId: org.id });
  });
  await db.transaction(async (tx) => {
    for (const [nick, role] of [
      ["AT5_Bruma", previewRoles.rivalAtlasVal],
      ["KVX_Bruma", previewRoles.rivalKorvaxVal],
      ["MT_Bruma", previewRoles.rivalMelillaVal],
    ] as const) {
      const [p] = await tx
        .select()
        .from(s.players)
        .where(eq(s.players.nick, nick))
        .for("update");
      if (!p || p.userId) continue;
      const [u] = await tx
        .insert(s.users)
        .values({
          email: role.email,
          passwordHash: hashPassword(previewPassword),
        })
        .returning();
      await tx
        .update(s.players)
        .set({ userId: u.id })
        .where(eq(s.players.id, p.id));
    }
  });
  await db.transaction(async (tx) => {
    const marker = "demo_rendimiento_apertura_v1";
    await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${marker}))`);
    const [done] = await tx
      .select()
      .from(s.auditLog)
      .where(eq(s.auditLog.action, marker))
      .limit(1);
    if (done) return;
    const [org] = await tx
      .select()
      .from(s.users)
      .where(eq(s.users.email, previewRoles.organizacion.email));
    const series = await tx
      .select({ match: s.matches, game: s.games.slug })
      .from(s.matches)
      .innerJoin(s.tournaments, eq(s.tournaments.id, s.matches.tournamentId))
      .innerJoin(s.games, eq(s.games.id, s.tournaments.gameId))
      .where(
        and(
          eq(s.matches.status, "official"),
          inArray(
            s.tournaments.slug,
            circuits.map((c) => c.slug + "-apertura"),
          ),
        ),
      );
    for (const { match: m, game } of series) {
      if (!m.regAId || !m.regBId) continue;
      const [act] = await latestSheets(tx, [m.id]);
      if (!act || act.playerSheet) continue;
      const roster = (await sheetRoster(tx, m.regAId, m.regBId)).filter(
        (p) => p.role === "starter",
      );
      const sides = [m.regAId, m.regBId].map((reg) =>
        roster.filter((p) => p.registration === reg),
      );
      if (sides.some((side) => side.length !== 5)) continue;
      // Series ficticias de la demo local. Las bajas de cada lado cuadran con las muertes del rival.
      const kills = sides.map((side, team) =>
        side.map(
          (_, i) =>
            (game === "league-of-legends" ? 4 : 22) +
            ((m.id + 3 * i + team * 5) % 9),
        ),
      );
      const lines = sides.flatMap((side, team) =>
        side.map((p, i) => ({
          playerId: p.id,
          kills: kills[team][i],
          deaths: kills[1 - team][4 - i],
          assists: 5 + ((m.id + i * 7) % 13),
        })),
      );
      await savePlayerLines(tx, m.id, act.id, sheetTag(null), lines, org.id);
    }
    await tx
      .insert(s.auditLog)
      .values({ action: marker, entity: "demo", actorId: org.id });
  });
  await dispatchOutbox(db, { limit: 250 });
}
