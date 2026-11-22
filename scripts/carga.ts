/**
 * Ensayo de carga (hipótesis sin datos reales): open de 64 equipos,
 * check-in concentrado en el último minuto y 32 partidos confirmados a la vez.
 * Se ejecuta contra la base de pruebas: `pnpm tsx scripts/carga.ts`.
 */
import "dotenv/config";
import { eq, and } from "drizzle-orm";
import { freshDb } from "../tests/helpers";
import * as s from "../src/db/schema";
import { registerClub, freezeRosters, checkIn, generateBracket, reportResult, DomainError } from "../src/lib/competition";

const db = await freshDb();
const [val] = await db.select().from(s.games).where(eq(s.games.short, "VAL"));
const clubs = await db.select().from(s.clubs);
for (let i = clubs.length; i < 70; i++) {
  const [c] = await db.insert(s.clubs).values({ slug: `club-carga-${i}`, name: `Club de carga ${i}`, tag: `C${i}` }).returning();
  for (let j = 0; j < 5; j++) {
    const [p] = await db.insert(s.players).values({ nick: `carga_${i}_${j}`, mainGameId: val.id }).returning();
    await db.insert(s.clubMembers).values({ clubId: c.id, playerId: p.id, gameId: val.id, role: j ? "player" : "captain" });
  }
  clubs.push(c);
}
const startsAt = new Date(Date.now() + 5 * 864e5);
const [t] = await db.insert(s.tournaments).values({ gameId: val.id, slug: "open-carga", name: "Open de carga", startsAt, registrationClosesAt: new Date(startsAt.getTime() - 3 * 864e5), checkinClosesAt: new Date(startsAt.getTime() - 60_000), slots: 64, status: "registration", points: { "1": 100 } }).returning();

const stats = (xs: number[]) => { const a = [...xs].sort((x, y) => x - y); return { n: a.length, p50: a[Math.floor(a.length * 0.5)], p95: a[Math.floor(a.length * 0.95)], max: a[a.length - 1] }; };
async function burst<T>(label: string, jobs: (() => Promise<T>)[]) {
  const lat: number[] = []; const errors: Record<string, number> = {};
  const t0 = performance.now();
  await Promise.all(jobs.map(async (j) => { const a = performance.now(); try { await j(); } catch (e) { const k = e instanceof DomainError ? e.code : "ERROR"; errors[k] = (errors[k] ?? 0) + 1; } lat.push(performance.now() - a); }));
  const total = performance.now() - t0;
  console.log(JSON.stringify({ fase: label, total_ms: Math.round(total), lat_ms: Object.fromEntries(Object.entries(stats(lat)).map(([k, v]) => [k, Math.round(v)])), errores: errors }));
}

await burst("inscripción: 70 clubes a la vez para 64 plazas", clubs.map((c) => () => registerClub(db, { tournamentId: t.id, clubId: c.id })));
await freezeRosters(db, t.id);
const regs = await db.select().from(s.registrations).where(eq(s.registrations.tournamentId, t.id));
await burst("check-in: 64 equipos en el último minuto", regs.map((r, i) => () => checkIn(db, { registrationId: r.id, at: new Date(t.checkinClosesAt.getTime() - (i % 60) * 1000) })));
await generateBracket(db, t.id, {at:new Date(t.checkinClosesAt.getTime()+1)});
const r1 = await db.select().from(s.matches).where(and(eq(s.matches.tournamentId, t.id), eq(s.matches.round, 1)));
const club = async (regId: number) => (await db.select().from(s.registrations).where(eq(s.registrations.id, regId)))[0].clubId;
const pairs = await Promise.all(r1.map(async (m) => ({ m, a: await club(m.regAId!), b: await club(m.regBId!) })));
await burst("resultados: 32 partidos, los dos capitanes informan a la vez (64 transacciones)", pairs.flatMap(({ m, a, b }) => [
  () => reportResult(db, { matchId: m.id, clubId: a, scoreA: 2, scoreB: 1 }),
  () => reportResult(db, { matchId: m.id, clubId: b, scoreA: 2, scoreB: 1 }),
]));
const official = (await db.select().from(s.matches).where(and(eq(s.matches.tournamentId, t.id), eq(s.matches.round, 1), eq(s.matches.status, "official")))).length;
const r2 = await db.select().from(s.matches).where(and(eq(s.matches.tournamentId, t.id), eq(s.matches.round, 2), eq(s.matches.status, "scheduled")));
console.log(JSON.stringify({ comprobacion: { oficiales_ronda1: official, cruces_ronda2_completos: r2.length } }));
await db.$client.end();
