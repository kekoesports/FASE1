/**
 * Datos de demostración. Todo lo que crea este script es ficticio.
 * Los torneos se juegan a través del núcleo de competición, igual que en producción,
 * para que cuadros, clasificaciones y trofeos salgan de los mismos cálculos.
 */
import "dotenv/config";
import { disposableDatabase } from "../src/lib/demo";
import { and, eq, isNull } from "drizzle-orm";
import { createDb, type DB } from "../src/db";
import * as s from "../src/db/schema";
import { hashPassword } from "../src/lib/password";
import {
  registerClub, freezeRosters, checkIn, generateBracket, reportResult, openDispute, resolveDispute,
  publishStandings, setHold,
} from "../src/lib/competition";
import { dispatchOutbox } from "../src/lib/notifications";

export async function seed(db: DB, opts: { quiet?: boolean } = {}) {
  const log = (...a: unknown[]) => { if (!opts.quiet) console.log(...a); };
  const H = 3600_000, D = 24 * H;

  // ── Usuarios del equipo ──
  const [admin] = await db.insert(s.users).values({ email: "admin@fase1.test", passwordHash: hashPassword("Admin1234!"), role: "admin" }).returning();
  const [staff] = await db.insert(s.users).values({ email: "staff@fase1.test", passwordHash: hashPassword("Staff1234!"), role: "staff" }).returning();

  // ── Juegos ──
  const gameRows = await db.insert(s.games).values([
    { slug: "league-of-legends", name: "League of Legends", short: "LOL", accent: "#C9A45C", sort: 1 },
    { slug: "counter-strike-2", name: "Counter-Strike 2", short: "CS2", accent: "#F08A24", sort: 2 },
    { slug: "valorant", name: "VALORANT", short: "VAL", accent: "#FF4655", sort: 3 },
    { slug: "pubg-mobile", name: "PUBG MOBILE", short: "PUBGM", accent: "#E6C229", sort: 4, visible: false },
  ]).returning();
  const G = Object.fromEntries(gameRows.map((g) => [g.short, g])) as Record<string, typeof gameRows[number]>;

  await db.insert(s.trophyTypes).values([
    { code: "open_champion", name: "Campeón de Open", tier: "gold" },
    { code: "open_finalist", name: "Finalista de Open", tier: "silver" },
    { code: "season_champion", name: "Campeón de temporada", tier: "season" },
  ]);

  // ── Clubes ──
  const clubDefs = [
    ["atalaya-esports", "Atalaya Esports", "ATA"], ["cierzo-gaming", "Cierzo Gaming", "CIE"],
    ["faro-sur", "Faro Sur", "FAR"], ["levante-unido", "Levante Unido", "LEV"],
    ["nebula-club", "Nébula Club", "NEB"], ["rompeolas", "Rompeolas", "ROM"],
    ["sierra-negra", "Sierra Negra", "SNG"], ["tercio-norte", "Tercio Norte", "TER"],
  ] as const;
  const clubRows = await db.insert(s.clubs).values(clubDefs.map(([slug, name, tag]) => ({ slug, name, tag, admission:"approved", partner:tag==="ATA" }))).returning();
  const C = Object.fromEntries(clubRows.map((c) => [c.tag, c])) as Record<string, typeof clubRows[number]>;

  // ── Jugadores: 6 por club y juego ──
  const syll = ["ka", "ro", "mi", "ze", "lu", "to", "na", "vi", "xe", "da", "po", "ri", "su", "fe", "jo", "ne"];
  const named: Record<string, string[]> = { "VAL:ATA": ["vega", "ibx", "noa7", "leire", "unax", "aitz"] };
  let k = 0;
  const createPlayer = async (nick: string, game: string, extra: Partial<typeof s.players.$inferInsert> = {}) => {
    const [p] = await db.insert(s.players).values({ nick, mainGameId: G[game].id, ...extra }).returning();
    return p;
  };
  const join = (clubTag: string, game: string, playerId: number, role: "captain" | "player", at: Date) =>
    db.insert(s.clubMembers).values({ clubId: C[clubTag].id, playerId, gameId: G[game].id, role, joinedAt: at });

  const t0 = new Date("2026-06-01T10:00:00Z");
  const playersByKey: Record<string, number[]> = {};
  for (const game of ["LOL", "CS2", "VAL"]) {
    for (const club of clubRows) {
      const key = `${game}:${club.tag}`;
      const nicks = named[key] ?? Array.from({ length: 6 }, () => {
        const n = syll[k % 16] + syll[(k * 7 + 3) % 16] + (k % 3 === 0 ? String(k % 10) : "");
        k++;
        return `${n}${game === "VAL" ? "" : game === "CS2" ? "_cs" : "_lol"}${k}`;
      });
      playersByKey[key] = [];
      for (let i = 0; i < nicks.length; i++) {
        // noa7 juega en Faro Sur hasta el otoño de 2026 y luego ficha por Atalaya
        if (nicks[i] === "noa7") continue;
        const p = await createPlayer(nicks[i], game, { isMinor: nicks[i] === "aitz" });
        playersByKey[key].push(p.id);
        await join(club.tag, game, p.id, i === 0 ? "captain" : "player", new Date(t0.getTime() + i * 1000));
      }
    }
  }
  // noa7: sustituye al 6.º de Faro Sur en VALORANT durante el verano
  const noa = await createPlayer("noa7", "VAL", { realName: "Dato privado de ejemplo" });
  const farVal = playersByKey["VAL:FAR"];
  await db.update(s.clubMembers).set({ leftAt: new Date("2026-06-30T00:00:00Z") })
    .where(and(eq(s.clubMembers.playerId, farVal[5]), eq(s.clubMembers.gameId, G.VAL.id)));
  await db.insert(s.clubMembers).values({ clubId: C.FAR.id, playerId: noa.id, gameId: G.VAL.id, role: "player", joinedAt: new Date("2026-07-01T00:00:00Z") });

  // Cuentas de ejemplo para capitán y jugador
  const [capUser] = await db.insert(s.users).values({ email: "vega@fase1.test", passwordHash: hashPassword("Vega1234!"), role: "player" }).returning();
  const [noaUser] = await db.insert(s.users).values({ email: "noa7@fase1.test", passwordHash: hashPassword("Noa71234!"), role: "player" }).returning();
  await db.update(s.players).set({ userId: capUser.id }).where(eq(s.players.nick, "vega"));
  await db.update(s.players).set({ userId: noaUser.id }).where(eq(s.players.id, noa.id));

  // ── Normativa ──
  const sections = (game: string) => [
    { title: "Inscripción y plantillas", body: `Cada club inscribe entre 5 y 8 jugadores de ${game}. La plantilla se congela al cerrar la inscripción y solo esos jugadores pueden disputar el torneo.` },
    { title: "Formato y desempates", body: "Eliminación simple al mejor de tres. En la clasificación de temporada, un empate a puntos se resuelve por el mejor puesto en el torneo más reciente. Si persiste, el puesto se comparte." },
    { title: "Partidos, pausas y reclamaciones", body: "Los capitanes informan del resultado desde el partido. El rival lo confirma o lo reclama en un plazo de 15 minutos con evidencia. El árbitro resuelve y su decisión es oficial." },
    { title: "Conducta y sanciones", body: "Se aplica el código de convivencia de la liga. Las sanciones son leves, graves o muy graves según gravedad, intención y reiteración." },
  ];
  const rulesBy: Record<string, number> = {};
  for (const g of ["LOL", "CS2", "VAL"]) {
    const [r] = await db.insert(s.rules).values({ gameId: G[g].id, version: "2.1", sections: sections(G[g].name), effectiveAt: new Date("2026-09-01T00:00:00Z"), status: "published" }).returning();
    rulesBy[g] = r.id;
  }
  await db.insert(s.rules).values({ gameId: G.LOL.id, version: "2.2", sections: sections("League of Legends"), effectiveAt: new Date("2027-01-01T00:00:00Z"), status: "draft" });

  // ── Temporadas ──
  const season: Record<string, number> = {};
  for (const g of ["LOL", "CS2", "VAL"]) {
    const [se] = await db.insert(s.seasons).values({ gameId: G[g].id, name: "Temporada 2026-27", year: 2026, finalsAt: new Date("2027-05-22T16:00:00Z") }).returning();
    season[g] = se.id;
  }
  const POINTS = { "1": 100, "2": 70, "3": 45, "5": 20 };

  // Ranking de fuerza para decidir ganadores de forma reproducible
  const strength: Record<string, string[]> = {
    VAL: ["TER", "ATA", "ROM", "CIE", "NEB", "FAR", "LEV", "SNG"],
    LOL: ["NEB", "SNG", "ATA", "TER", "CIE", "ROM", "FAR", "LEV"],
    CS2: ["LEV", "ATA", "CIE", "TER", "SNG", "ROM", "NEB", "FAR"],
  };

  async function makeTournament(game: string, slug: string, name: string, startsAt: Date, opts: { seasonless?: boolean; slots?: number; broadcastFinal?: boolean } = {}) {
    const [t] = await db.insert(s.tournaments).values({
      gameId: G[game].id, seasonId: opts.seasonless ? null : season[game], slug, name, startsAt,
      registrationClosesAt: new Date(startsAt.getTime() - 3 * D), checkinClosesAt: new Date(startsAt.getTime() - 15 * 60_000),
      slots: opts.slots ?? 8, status: "registration", rulesId: rulesBy[game], points: POINTS, broadcastFinal: opts.broadcastFinal ?? false,
    }).returning();
    return t;
  }
  async function fill(t: typeof s.tournaments.$inferSelect, tags: string[]) {
    for (const tag of tags) await registerClub(db, { tournamentId: t.id, clubId: C[tag].id, now: new Date(t.registrationClosesAt.getTime() - D) });
  }
  async function prepare(t: typeof s.tournaments.$inferSelect, tags: string[]) {
    await fill(t, tags);
    await freezeRosters(db, t.id, t.registrationClosesAt);
    const regs = await db.select().from(s.registrations).where(eq(s.registrations.tournamentId, t.id));
    for (const r of regs) await checkIn(db, { registrationId: r.id, at: new Date(t.checkinClosesAt.getTime() - 20 * 60_000) });
    await generateBracket(db, t.id, {at:new Date(t.checkinClosesAt.getTime()+1)});
  }
  const clubOf = async (regId: number) => (await db.select().from(s.registrations).where(eq(s.registrations.id, regId)))[0].clubId;
  const tagOf = (clubId: number) => clubRows.find((c) => c.id === clubId)!.tag;
  async function playMatch(m: typeof s.matches.$inferSelect, game: string, upset = false) {
    const [ca, cb] = [await clubOf(m.regAId!), await clubOf(m.regBId!)];
    const rank = strength[game];
    let aWins = rank.indexOf(tagOf(ca)) < rank.indexOf(tagOf(cb));
    if (upset) aWins = !aWins;
    const close = (m.id % 3) === 0;
    const [sa, sb] = aWins ? [2, close ? 1 : 0] : [close ? 1 : 0, 2];
    await reportResult(db, { matchId: m.id, clubId: ca, scoreA: sa, scoreB: sb });
    await reportResult(db, { matchId: m.id, clubId: cb, scoreA: sa, scoreB: sb });
  }
  async function playRounds(t: typeof s.tournaments.$inferSelect, game: string, uptoRound = 99, upsets: number[] = []) {
    for (let round = 1; round <= uptoRound; round++) {
      const ms = await db.select().from(s.matches).where(and(eq(s.matches.tournamentId, t.id), eq(s.matches.round, round)));
      if (!ms.length) break;
      for (const m of ms) if (m.status === "scheduled") await playMatch(m, game, upsets.includes(m.round * 10 + m.position));
    }
  }

  // ── VALORANT ──
  const valVerano = await makeTournament("VAL", "val-copa-verano-2026", "Copa de Verano 2026", new Date("2026-07-18T15:00:00Z"), { seasonless: true });
  await prepare(valVerano, strength.VAL);
  // Faro Sur gana la Copa de Verano (sorpresas en sus cruces)
  await playRounds(valVerano, "VAL", 99, [13, 21, 30]);
  // noa7 deja Faro Sur y ficha por Atalaya; aitz pasa a suplente
  await db.update(s.clubMembers).set({ leftAt: new Date("2026-09-15T00:00:00Z") })
    .where(and(eq(s.clubMembers.playerId, noa.id), isNull(s.clubMembers.leftAt)));
  const ataVal = playersByKey["VAL:ATA"]; // vega, ibx, leire, unax, aitz
  await db.insert(s.clubMembers).values({ clubId: C.ATA.id, playerId: noa.id, gameId: G.VAL.id, role: "player", joinedAt: new Date("2026-09-15T00:00:00Z") });
  await db.update(s.clubMembers).set({ joinedAt: new Date("2026-09-16T00:00:00Z") })
    .where(and(eq(s.clubMembers.playerId, ataVal[4]), eq(s.clubMembers.gameId, G.VAL.id)));

  const valO1 = await makeTournament("VAL", "val-open-1", "Open 1 · Otoño", new Date("2026-10-17T15:00:00Z"));
  await prepare(valO1, strength.VAL);
  await playRounds(valO1, "VAL", 99, [30]); // Atalaya gana la final a Tercio Norte
  await publishStandings(db, season.VAL, admin.id);

  const valO2 = await makeTournament("VAL", "val-open-2", "Open 2 · Invierno", new Date("2026-11-14T15:00:00Z"));
  await prepare(valO2, strength.VAL);
  await playRounds(valO2, "VAL", 2);
  // Final con reclamación: Atalaya reclama el 2–1 y el árbitro lo confirma
  const [fin] = await db.select().from(s.matches).where(and(eq(s.matches.tournamentId, valO2.id), eq(s.matches.round, 3)));
  const [fa, fb] = [await clubOf(fin.regAId!), await clubOf(fin.regBId!)];
  const terIsA = tagOf(fa) === "TER";
  await reportResult(db, { matchId: fin.id, clubId: C.TER.id, scoreA: terIsA ? 2 : 1, scoreB: terIsA ? 1 : 2 });
  const d = await openDispute(db, { matchId: fin.id, clubId: terIsA ? fb : fa, reason: "Desconexión en el mapa 3 sin pausa técnica", evidence: ["captura-1.png", "captura-2.png"] });
  await resolveDispute(db, { disputeId: d.id, scoreA: terIsA ? 2 : 1, scoreB: terIsA ? 1 : 2, actorId: staff.id, resolution: "La pausa no se pidió a tiempo según el art. 3. Se mantiene el resultado." });
  await publishStandings(db, season.VAL, admin.id);

  const valO3 = await makeTournament("VAL", "val-open-3", "Open 3 · Navidad", new Date("2026-12-12T15:00:00Z"), { slots: 12, broadcastFinal: true });
  await fill(valO3, ["TER", "ATA", "ROM", "CIE", "NEB", "FAR"]);

  // ── League of Legends: Open 2 en juego hoy ──
  const lolO1 = await makeTournament("LOL", "lol-open-1", "Open 1 · Otoño", new Date("2026-10-24T15:00:00Z"));
  await prepare(lolO1, strength.LOL);
  await playRounds(lolO1, "LOL");
  await publishStandings(db, season.LOL, admin.id);
  const lolO2 = await makeTournament("LOL", "lol-open-2", "Open 2 · Invierno", new Date("2026-11-21T15:00:00Z"), { broadcastFinal: true });
  await prepare(lolO2, strength.LOL);
  const qf = await db.select().from(s.matches).where(and(eq(s.matches.tournamentId, lolO2.id), eq(s.matches.round, 1))).orderBy(s.matches.position);
  await playMatch(qf[0], "LOL");
  await playMatch(qf[1], "LOL");
  // Cuarto 3: resultado reclamado, en la cola del árbitro
  const [q3a, q3b] = [await clubOf(qf[2].regAId!), await clubOf(qf[2].regBId!)];
  await reportResult(db, { matchId: qf[2].id, clubId: q3a, scoreA: 2, scoreB: 1 });
  await openDispute(db, { matchId: qf[2].id, clubId: q3b, reason: "Elegibilidad de un suplente que no estaba en la plantilla congelada", evidence: ["captura-lobby.png"] });
  await db.update(s.matches).set({ status: "live" }).where(eq(s.matches.id, qf[3].id));
  const [lolFinal] = await db.select().from(s.matches).where(and(eq(s.matches.tournamentId, lolO2.id), eq(s.matches.round, 3)));
  await setHold(db, lolFinal.id, true, admin.id);

  // ── Counter-Strike 2: inscripción abierta del Open 3 ──
  const csO1 = await makeTournament("CS2", "cs2-open-1", "Open 1 · Otoño", new Date("2026-10-10T15:00:00Z"));
  await prepare(csO1, strength.CS2); await playRounds(csO1, "CS2");
  const csO2 = await makeTournament("CS2", "cs2-open-2", "Open 2 · Invierno", new Date("2026-11-07T15:00:00Z"));
  await prepare(csO2, strength.CS2); await playRounds(csO2, "CS2", 99, [30]);
  await publishStandings(db, season.CS2, admin.id);
  const csO3 = await makeTournament("CS2", "cs2-open-3", "Open 3 · Navidad", new Date("2026-12-05T15:00:00Z"), { slots: 16 });
  await fill(csO3, ["LEV", "ATA", "CIE", "TER", "SNG"]);

  // ── Noticias ──
  const now = new Date();
  const newsRows: (typeof s.news.$inferInsert)[] = [
    { slug: "tercio-norte-gana-open-2-valorant", title: "Tercio Norte gana el Open 2 y empata en cabeza con Atalaya", excerpt: "Ganó una final reclamada por desconexión. El árbitro mantuvo el 2–1 y la temporada llega igualada al Open 3.", body: "Tercio Norte se impuso en la final del Open 2 de VALORANT. Atalaya Esports reclamó el resultado por una desconexión en el tercer mapa; el árbitro revisó las capturas y mantuvo el 2–1 porque la pausa técnica no se pidió a tiempo.\n\nCon este título, Tercio Norte y Atalaya comparten los 170 puntos en la cabeza de la clasificación. El desempate favorece a Tercio Norte por su mejor puesto en el torneo más reciente.", gameId: G.VAL.id, featured: true, status: "published", publishAt: new Date("2026-11-15T10:00:00Z"), coverAlt: "Imagen pendiente de la final del Open 2 de VALORANT" },
    { slug: "inscripcion-open-3-cs2", title: "Abierta la inscripción del Open 3 de Counter-Strike 2", excerpt: "Dieciséis plazas, eliminación simple al mejor de tres y final el sábado 5 de diciembre.", body: "La inscripción cierra tres días antes del torneo. La plantilla se congela en ese momento.", gameId: G.CS2.id, status: "published", publishAt: new Date("2026-11-12T10:00:00Z"), coverAlt: "Imagen pendiente del Open 3 de Counter-Strike 2" },
    { slug: "cuartos-lol-open-2-hoy", title: "Hoy se juegan los cuartos del Open 2 de League of Legends", excerpt: "Cuatro cruces desde las 16:00. La final se emite en directo.", body: "Los cuartos de final arrancan a las 16:00. Nébula Club defiende el título del Open 1.", gameId: G.LOL.id, status: "published", publishAt: new Date("2026-11-20T18:00:00Z"), coverAlt: "Imagen pendiente del Open 2 de League of Legends" },
    { slug: "normativa-lol-2-2", title: "Así cambia la normativa de League of Legends en enero", excerpt: "La versión 2.2 entra en vigor el 1 de enero. Te contamos qué cambia.", body: "Borrador en revisión.", gameId: G.LOL.id, status: "draft", coverAlt: "" },
    { slug: "calendario-diciembre", title: "Calendario de diciembre en los tres juegos", excerpt: "Dos opens y una semana de descanso antes de Navidad.", body: "Counter-Strike 2 juega el 5 de diciembre y VALORANT el 12.", status: "published", publishAt: new Date("2026-11-10T10:00:00Z"), coverAlt: "Imagen pendiente del calendario" },
    { slug: "faro-sur-copa-verano", title: "Faro Sur, campeón sorpresa de la Copa de Verano", excerpt: "Partía como sexto cabeza de serie y no perdió ni una serie.", body: "Faro Sur ganó la Copa de Verano de VALORANT tras eliminar a los tres primeros cabezas de serie.", gameId: G.VAL.id, status: "published", publishAt: new Date("2026-07-19T10:00:00Z"), coverAlt: "Imagen pendiente de la Copa de Verano" },
    { slug: "guia-inscribir-club", title: "Guía rápida para inscribir a tu club en un open", excerpt: "Plantilla, check-in y qué pasa si llegas tarde.", body: "Pendiente de publicar.", status: "scheduled", publishAt: new Date(now.getTime() + 2 * D), coverAlt: "Imagen pendiente de la guía" },
  ];
  await db.insert(s.news).values(newsRows.map((n) => ({ ...n, authorId: staff.id })));

  // ── Patrocinadores (marcadores) ──
  await db.insert(s.sponsors).values([
    { name: "Patrocinador principal", url: "https://example.com/principal", tier: "principal", sort: 1 },
    ...[2, 3, 4, 5, 6].map((i) => ({ name: `Patrocinador ${i}`, url: `https://example.com/p${i}`, tier: "colaborador" as const, sort: i, validUntil: i === 4 ? new Date("2026-12-31T23:00:00Z") : null })),
  ]);

  // Entregar los avisos de trofeos generados
  while ((await dispatchOutbox(db)) > 0) { /* vaciar */ }
  log("Datos de ejemplo creados.");
  log("Accesos: admin@fase1.test / Admin1234!  ·  staff@fase1.test / Staff1234!  ·  vega@fase1.test / Vega1234! (capitán)  ·  noa7@fase1.test / Noa71234!");
}

if (process.argv[1]?.replace(/\\/g, "/").endsWith("scripts/seed.ts")) {
  const url=process.argv[2] ?? process.env.DATABASE_URL ?? "";
  if(!disposableDatabase(url)) throw new Error("Usa una base de demo o pruebas.");
  const db=createDb(url);
  await seed(db);
  await db.$client.end();
}
