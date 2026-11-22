import {renderRosterRule} from "./roster-policy";
import { latestSheets, resultOrigin } from "./map-sheets";
import { and, asc, desc, eq, gt, inArray, isNull, lte, or, sql, ne } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { getDb } from "@/db";
import {
  games, news, sponsors, tournaments, matches, registrations, clubs, seasons, standingsVersions,
  rules, players, clubMembers, trophies, trophyTypes, registrationRoster, disputes, notifications,
} from "@/db/schema";
import { tournamentPlacements, placementsForMatches } from "./competition";

const db = () => getDb();

export async function gameBySlug(slug: string) {
  const [g] = await db().select().from(games).where(and(eq(games.slug, slug), eq(games.visible, true)));
  return g ?? null;
}

const visibleNews = () => or(eq(news.status, "published"), and(eq(news.status, "scheduled"), lte(news.publishAt, new Date())));

export async function latestNews(limit = 5, gameId?: number, section?:string) {
  return db().select({ n: news, game: games }).from(news).leftJoin(games, eq(games.id, news.gameId))
    .where(and(visibleNews(), section?eq(news.section,section):undefined, gameId ? eq(news.gameId, gameId) : undefined, or(isNull(news.gameId), eq(games.visible, true))))
    .orderBy(desc(news.featured), desc(news.publishAt)).limit(limit);
}
export async function newsBySlug(slug: string) {
  const [r] = await db().select({ n: news, game: games }).from(news).leftJoin(games, eq(games.id, news.gameId))
    .where(and(eq(news.slug, slug), visibleNews(),or(isNull(news.gameId),eq(games.visible,true))));
  return r ?? null;
}

export async function newsTournament(id: number | null) {
  if (!id) return null;
  const [row] = await db().select({ tournament: tournaments, gameSlug: games.slug }).from(tournaments)
    .innerJoin(games, eq(games.id, tournaments.gameId))
    .where(and(eq(tournaments.id, id), ne(tournaments.status, "draft"), eq(games.visible, true)));
  return row ?? null;
}

export async function activeSponsors(placement = "home") {
  return db().select().from(sponsors)
    .where(and(eq(sponsors.placement,placement),placement.split("/")[0]==="counter-strike-2"?inArray(sponsors.category,["general","regulated"]):eq(sponsors.category,"general"),eq(sponsors.active, true), or(isNull(sponsors.validUntil), gt(sponsors.validUntil, new Date()))))
    .orderBy(asc(sponsors.tier), asc(sponsors.sort));
}

export async function tournamentsForGame(gameId: number) {
  const rows = await db().select().from(tournaments).where(and(eq(tournaments.gameId, gameId), ne(tournaments.status, "draft")))
    .orderBy(desc(tournaments.startsAt));
  if (!rows.length) return [] as (typeof rows[number] & {entrants:string[];checks:number;people:number;registered:number})[];
  const entrants=await db().select({t:registrations.tournamentId,name:clubs.name}).from(registrations).innerJoin(clubs,eq(clubs.id,registrations.clubId)).where(and(inArray(registrations.tournamentId,rows.map(t=>t.id)),ne(registrations.status,"withdrawn"))).orderBy(clubs.name);
  const counts = await db().select({ t: registrations.tournamentId, n: sql<number>`count(*)::int`,checks:sql<number>`count(*) filter(where status=\x27checked_in\x27)::int`,people:sql<number>`coalesce(sum(case when roster_frozen_at is not null then (select count(*) from registration_roster rr where rr.registration_id=registrations.id) else coalesce(jsonb_array_length(starter_ids),5)+coalesce(jsonb_array_length(bench_ids),0) end),0)::int` }).from(registrations)
    .where(and(inArray(registrations.tournamentId,rows.map(t=>t.id)),ne(registrations.status,"withdrawn"))).groupBy(registrations.tournamentId);
  return rows.map((t) => ({ ...t, entrants:entrants.filter(e=>e.t===t.id).map(e=>e.name),checks:counts.find(c=>c.t===t.id)?.checks??0,people:counts.find(c=>c.t===t.id)?.people??0,registered: counts.find((c) => c.t === t.id)?.n ?? 0 }));
}

export async function gameStatusLine(gameId: number) {
  const ts = await tournamentsForGame(gameId);
  const live = ts.find((t) => t.status === "live");
  if (live) return { kind: "live" as const, text: `${live.name.split(" · ")[0]} en juego` };
  const reg = [...ts].reverse().find((t) => t.status === "registration");
  if (reg) return { kind: "registration" as const, text: `Inscripción abierta · ${reg.name.split(" · ")[0]}` };
  const next = [...ts].reverse().find((t) => t.startsAt > new Date());
  if (next) return { kind: "upcoming" as const, text: `Próximo open: ${new Intl.DateTimeFormat("es-ES", { weekday: "long", day: "numeric", month: "short", timeZone: "Europe/Madrid" }).format(next.startsAt)}` };
  return { kind: "idle" as const, text: "Temporada en pausa" };
}

const ra = alias(registrations, "ra");
const rb = alias(registrations, "rb");
const ca = alias(clubs, "ca");
const cb = alias(clubs, "cb");

export async function matchesWithClubs(where: ReturnType<typeof and>, recentLimit?: number) {
  const query = db().select({
    m: matches, t: tournaments, a: ca, b: cb,
  }).from(matches)
    .innerJoin(tournaments, eq(tournaments.id, matches.tournamentId))
    .leftJoin(ra, eq(ra.id, matches.regAId)).leftJoin(ca, eq(ca.id, ra.clubId))
    .leftJoin(rb, eq(rb.id, matches.regBId)).leftJoin(cb, eq(cb.id, rb.clubId))
    .where(where);
  if (recentLimit !== undefined) {
    return query.orderBy(desc(matches.officialAt), desc(matches.round), desc(matches.id)).limit(recentLimit);
  }
  return query.orderBy(asc(matches.scheduledAt), asc(matches.round), asc(matches.position));
}

export async function upcomingMatches(gameId: number, limit = 10) {
  const rows = await matchesWithClubs(and(eq(tournaments.gameId, gameId), inArray(matches.status, ["scheduled", "live", "review", "pending"])));
  return rows.slice(0, limit);
}

export async function profileFixtures(filter: {club:number}|{player:number; extra?:number[]}) {
  const regs = "club" in filter ? db().select({id:registrations.id}).from(registrations).where(eq(registrations.clubId,filter.club))
    : db().select({id:registrationRoster.registrationId}).from(registrationRoster).where(eq(registrationRoster.playerId,filter.player));
  return matchesWithClubs(and(inArray(matches.status,["live","review","scheduled"]),ne(tournaments.status,"draft"),
    inArray(tournaments.gameId,db().select({id:games.id}).from(games).where(eq(games.visible,true))),
    sql`${matches.regAId} is not null and ${matches.regBId} is not null`,
    or(inArray(matches.regAId,regs),inArray(matches.regBId,regs),"extra" in filter && filter.extra?.length?inArray(matches.id,filter.extra):undefined)));
}

export async function tournamentBySlug(gameId: number, slug: string) {
  const [t] = await db().select().from(tournaments).where(and(eq(tournaments.gameId, gameId), eq(tournaments.slug, slug)));
  if (!t) return null;
  const ms = await matchesWithClubs(eq(matches.tournamentId, t.id));
  const regs = await db().select({ r: registrations, c: clubs }).from(registrations).innerJoin(clubs, eq(clubs.id, registrations.clubId))
    .where(eq(registrations.tournamentId, t.id)).orderBy(asc(registrations.seed));
  const placements = await tournamentPlacements(getDb(), t.id);
  const [rule]=t.rulesId?await db().select().from(rules).where(eq(rules.id,t.rulesId)):[];
  return { t, ms, regs:regs.filter(row=>row.r.status!=="withdrawn"), placements, rule };
}

export function seasonsForGame(gameId: number) {
  return db().select().from(seasons).where(eq(seasons.gameId, gameId))
    .orderBy(desc(seasons.year), desc(seasons.id));
}
export async function currentSeason(gameId: number) {
  return (await seasonsForGame(gameId).limit(1))[0] ?? null;
}

/** Última versión publicada. El público no ve cálculos sin publicar. */
export async function publishedStandings(seasonId: number) {
  const [v] = await db().select().from(standingsVersions).where(eq(standingsVersions.seasonId, seasonId))
    .orderBy(desc(standingsVersions.version)).limit(1);
  if (!v) return null;
  const minors = new Set((await db().select({nick: players.nick}).from(players).where(eq(players.isMinor, true))).map(p => p.nick));
  for (const row of v.data) for (const b of row.breakdown) b.roster = b.roster.filter(nick => !minors.has(nick));
  return v;
}

export async function publishedRules(gameId: number) {
  const [r] = await db().select().from(rules).where(and(eq(rules.gameId, gameId), eq(rules.status, "published"), eq(rules.scope,"game")))
    .orderBy(desc(rules.effectiveAt)).limit(1);
  if(!r)return null;
  const [game]=await db().select({bench:games.benchLimit}).from(games).where(eq(games.id,gameId));
  return {...r,sections:r.sections.map(s=>({...s,body:renderRosterRule(s.body,game.bench)}))};
}

export async function allClubs() {
  return db().select().from(clubs).where(eq(clubs.admission,"approved")).orderBy(asc(clubs.name));
}

export async function searchPlayers(q: string, offset = 0, limit = 60) {
  const rows = await db().select({ p: players, g: games }).from(players).leftJoin(games, eq(games.id, players.mainGameId))
    .where(q ? sql`${players.nick} ilike ${"%" + q + "%"}` : undefined).orderBy(asc(players.nick)).offset(offset).limit(limit);
  const ids = rows.map((r) => r.p.id);
  const counts = ids.length ? await db().select({ id: trophies.playerId, n: sql<number>`count(*)::int` }).from(trophies)
    .innerJoin(trophyTypes, eq(trophyTypes.id, trophies.trophyTypeId))
    .where(and(inArray(trophies.playerId, ids), isNull(trophies.revokedAt), ne(trophyTypes.tier, "silver"))).groupBy(trophies.playerId) : [];
  return rows.map((r) => ({ ...r, titles: counts.find((c) => c.id === r.p.id)?.n ?? 0 }));
}

export async function playerProfile(nick: string) {
  const [p] = await db().select({ p: players, g: games }).from(players).leftJoin(games, eq(games.id, players.mainGameId)).where(eq(players.nick, nick));
  if (!p) return null;
  const memberships = await db().select({ m: clubMembers, c: clubs, g: games }).from(clubMembers)
    .innerJoin(clubs, eq(clubs.id, clubMembers.clubId)).innerJoin(games, eq(games.id, clubMembers.gameId))
    .where(eq(clubMembers.playerId, p.p.id)).orderBy(desc(clubMembers.joinedAt));
  const trophyRows = await db().select({ tr: trophies, tt: trophyTypes, t: tournaments, s: seasons, c: clubs, g: games }).from(trophies)
    .innerJoin(trophyTypes, eq(trophyTypes.id, trophies.trophyTypeId)).innerJoin(clubs, eq(clubs.id, trophies.clubId))
    .leftJoin(tournaments, eq(tournaments.id, trophies.tournamentId)).leftJoin(seasons, eq(seasons.id, trophies.seasonId))
    .leftJoin(games, or(eq(games.id, tournaments.gameId), eq(games.id, seasons.gameId)))
    .where(and(eq(trophies.playerId, p.p.id), isNull(trophies.revokedAt))).orderBy(desc(trophies.awardedAt));
  const history = await db().select({ r: registrations, t: tournaments, c: clubs, g: games }).from(registrationRoster)
    .innerJoin(registrations, eq(registrations.id, registrationRoster.registrationId))
    .innerJoin(tournaments, eq(tournaments.id, registrations.tournamentId))
    .innerJoin(clubs, eq(clubs.id, registrations.clubId)).innerJoin(games, eq(games.id, tournaments.gameId))
    .where(eq(registrationRoster.playerId, p.p.id)).orderBy(desc(tournaments.startsAt));
  const ids=[...new Set(history.map(h=>h.t.id))];
  const [allMatches,allRegs]=ids.length?await Promise.all([
    db().select().from(matches).where(inArray(matches.tournamentId,ids)),
    db().select({id:registrations.id,tournamentId:registrations.tournamentId}).from(registrations)
      .where(and(inArray(registrations.tournamentId,ids),eq(registrations.status,"checked_in"))).orderBy(registrations.seed),
  ]):[[],[]];
  const byEdition=new Map<number,typeof allMatches>();
  for(const m of allMatches){const group=byEdition.get(m.tournamentId);if(group)group.push(m);else byEdition.set(m.tournamentId,[m]);}
  const entries=new Map<number,number[]>();
  for(const r of allRegs){const group=entries.get(r.tournamentId);if(group)group.push(r.id);else entries.set(r.tournamentId,[r.id]);}
  const places=new Map(ids.map(id=>[id,placementsForMatches(byEdition.get(id)??[],entries.get(id)??[])]));
  const withPlacement=history.map(h=>({...h, placement:places.get(h.t.id)?.get(h.r.id)??null}));
  // Temporadas en juego del juego principal: el trofeo de temporada se muestra como «por conseguir»
  const season = p.p.mainGameId ? await currentSeason(p.p.mainGameId) : null;
  return { player: p.p, game: p.g, memberships, trophies: trophyRows, history: withPlacement, season };
}

export async function clubBySlug(slug: string) {
  const [c] = await db().select().from(clubs).where(and(eq(clubs.slug, slug),eq(clubs.admission,"approved")));
  if (!c) return null;
  const roster = await db().select({ m: clubMembers, p: players, g: games }).from(clubMembers)
    .innerJoin(players, eq(players.id, clubMembers.playerId)).innerJoin(games, eq(games.id, clubMembers.gameId))
    .where(and(eq(clubMembers.clubId, c.id), isNull(clubMembers.leftAt), eq(games.visible, true), eq(players.isMinor, false))).orderBy(asc(games.sort), asc(clubMembers.joinedAt));
  const titles = await db().select({ t: tournaments, g: games }).from(matches)
    .innerJoin(tournaments, eq(tournaments.id, matches.tournamentId)).innerJoin(games, eq(games.id, tournaments.gameId))
    .innerJoin(registrations, eq(registrations.id, matches.winnerRegId))
    .where(and(eq(registrations.clubId, c.id), eq(games.visible,true),eq(tournaments.status,"finished"), isNull(matches.nextMatchId), inArray(matches.stage,["knockout","final"]), eq(matches.status, "official")))
    .orderBy(desc(tournaments.startsAt));
  // Rivalidades: cruces oficiales contra cada club
  const [events,ms]=await Promise.all([
    db().select({t:tournaments,g:games,r:registrations}).from(registrations).innerJoin(tournaments,eq(tournaments.id,registrations.tournamentId)).innerJoin(games,eq(games.id,tournaments.gameId)).where(and(eq(registrations.clubId,c.id),eq(games.visible,true),ne(tournaments.status,"draft"),ne(registrations.status,"withdrawn"))).orderBy(desc(tournaments.startsAt)),
    matchesWithClubs(and(eq(matches.status,"official"),ne(tournaments.status,"draft"),inArray(tournaments.gameId,db().select({id:games.id}).from(games).where(eq(games.visible,true))),or(eq(ca.id,c.id),eq(cb.id,c.id))))
  ]);
  const sheets=new Map((await latestSheets(db(),ms.map(r=>r.m.id))).map(h=>[h.matchId,h]));
  const played=ms.flatMap(r=>{
    if(!r.a||!r.b||!r.m.winnerRegId)return [];
    const side=r.a.id===c.id?"A":"B",act=sheets.get(r.m.id);
    return [{id:r.m.id,event:r.t.id,gameId:r.t.gameId,rival:side==="A"?r.b.name:r.a.name,won:r.m.winnerRegId===(side==="A"?r.m.regAId:r.m.regBId),side,score:side==="A"?[r.m.scoreA,r.m.scoreB]:[r.m.scoreB,r.m.scoreA],maps:act?.mapSheet??[],origin:act?resultOrigin(act.reason,act.actorId):"Acta oficial"}];
  });
  const rivals = new Map<number, { club: typeof c; w: number; l: number }>();
  for (const r of ms) {
    if (!r.a || !r.b) continue;
    const other = r.a.id === c.id ? r.b : r.a;
    const won = (r.m.winnerRegId === r.m.regAId) === (r.a.id === c.id);
    const e = rivals.get(other.id) ?? { club: other, w: 0, l: 0 };
    if (won) e.w++; else e.l++;
    rivals.set(other.id, e);
  }
  return { club: c, roster, titles, events, played, rivals: [...rivals.values()].sort((x, y) => (y.w + y.l) - (x.w + x.l)) };
}

export async function playerNotifications(playerId: number) {
  return db().select().from(notifications).where(eq(notifications.playerId, playerId)).orderBy(desc(notifications.createdAt)).limit(10);
}

export async function openDisputes() {
  return db().select({ d: disputes, m: matches, t: tournaments, g: games, opener: clubs }).from(disputes)
    .innerJoin(matches, eq(matches.id, disputes.matchId)).innerJoin(tournaments, eq(tournaments.id, matches.tournamentId))
    .innerJoin(games, eq(games.id, tournaments.gameId)).innerJoin(clubs, eq(clubs.id, disputes.openedByClubId))
    .where(eq(disputes.status, "open")).orderBy(asc(disputes.openedAt));
}
