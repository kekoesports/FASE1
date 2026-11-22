import sitemap from "@/app/sitemap";
import robots from "@/app/robots";
import {pageMeta} from "@/lib/seo";
import { syncChannels } from "@/lib/live-channels";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { eq, and, isNull } from "drizzle-orm";
import { freshDb } from "./helpers";
import type { DB } from "@/db";
import * as s from "@/db/schema";
import { seedJornadas } from "../scripts/demo-jornadas";
import {
  matchDays,
  prepareMatch,
  vetoOrder,
  editionPool,
} from "@/lib/room-prep";
import { startMatch, reportResult } from "@/lib/competition";
import { weeklyPlaces } from "@/lib/weekly";
import { helpAnswer } from "@/lib/keko";
import { deliverClubMail } from "@/lib/club-mail";
describe("Jornadas del circuito", () => {
  let db: DB;
  beforeAll(async () => {
    db = await freshDb();
    for (const [slug, name, tag] of [
      ["korvax", "KORVAX", "KVX"],
      ["oxygen-gaming", "Oxygen", "OXY"],
      ["atlas-five", "Atlas", "A5"],
      ["melilla-titans", "Melilla", "MT"],
    ]) {
      await db
        .insert(s.clubs)
        .values({ slug, name, tag, admission: "approved", partner: true })
        .onConflictDoNothing();
    }
    await seedJornadas(db);
  });
  afterAll(async () => {
    await db?.$client.end();
  });
  for (const [slug, total] of [
    ["gsl-semanal", 6],
    ["liga-de-grupos", 7],
  ] as const)
    it(
      slug + " llega a la final con una serie como máximo por club y semana",
      async () => {
        const [cup] = await db
          .select()
          .from(s.tournaments)
          .where(eq(s.tournaments.slug, slug));
        const regs = await db
          .select()
          .from(s.registrations)
          .where(eq(s.registrations.tournamentId, cup.id));
        const fixtures = () =>
          db
            .select()
            .from(s.matches)
            .where(eq(s.matches.tournamentId, cup.id))
            .orderBy(s.matches.round, s.matches.position);
        expect(await fixtures()).toHaveLength(total);
        for (const { id } of await fixtures()) {
          const [m] = await db
            .select()
            .from(s.matches)
            .where(eq(s.matches.id, id));
          if (m.officialAt) continue;
          expect(m.regAId && m.regBId).toBeTruthy();
          let version = m.version;
          const sides = await Promise.all(
            [m.regAId!, m.regBId!].map(async (reg) => {
              const r = regs.find((r) => r.id === reg)!;
              const [cap] = await db
                .select()
                .from(s.clubMembers)
                .where(
                  and(
                    eq(s.clubMembers.clubId, r.clubId),
                    eq(s.clubMembers.gameId, cup.gameId),
                    eq(s.clubMembers.role, "captain"),
                    isNull(s.clubMembers.leftAt),
                  ),
                );
              return {
                reg,
                club: r.clubId,
                id: cap.playerId,
                players: r.starterIds!,
                bench: r.benchIds!,
              };
            }),
          );
          const update = (
            i: number,
            op: string,
            values: string[],
            v = version,
          ) =>
            prepareMatch(
              db,
              sides[i].id,
              { id, reg: sides[i].reg, op, version: v, values },
              +cup.startsAt + (m.round - 1) * 7 * 86400000 - 6.5 * 86400000,
            );
          expect((await startMatch(db, id)).started).toBe(false);
          for (const [i, side] of sides.entries()) {
            expect(side.players.length + side.bench.length).toBe(7);
            await expect(
              update(i, "lineup", side.players.slice(1).map(String)),
            ).rejects.toMatchObject({ code: "FIVE" });
            await update(
              i,
              "lineup",
              [...side.players.slice(0, 4), side.bench[0]].map(String),
            );
            version++;
            await expect(
              update(i, "lineup", side.players.map(String), version - 1),
            ).rejects.toMatchObject({ code: "STALE" });
            await update(i, "days", [
              String(matchDays(cup.startsAt, m.round)[1]),
            ]);
            version++;
          }
          if (cup.format === "gsl") {
            await expect(
              update(1, "veto", [editionPool[0]]),
            ).rejects.toMatchObject({ code: "TURN" });
            for (const [i, map] of editionPool.slice(0, 6).entries()) {
              await update(i % 2, "veto", [map]);
              version++;
            }
            const [latest] = await db
              .select()
              .from(s.matches)
              .where(eq(s.matches.id, id));
            expect(vetoOrder(latest)).toHaveLength(3);
            expect(+latest.scheduledAt!).toBe(
              matchDays(cup.startsAt, m.round)[1],
            );
          }
          expect((await startMatch(db, id)).started).toBe(true);
          for (const side of sides)
            await reportResult(db, {
              matchId: id,
              clubId: side.club,
              scoreA: 2,
              scoreB: 1,
            });
        }
        const rows = await fixtures(),
          [finished] = await db
            .select()
            .from(s.tournaments)
            .where(eq(s.tournaments.id, cup.id));
        expect(finished.status).toBe("finished");
        expect(
          weeklyPlaces(
            rows,
            regs.map((r) => r.id),
          ).get(rows.at(-1)!.winnerRegId!),
        ).toBe(1);
        for (const round of [1, 2, 3, 4]) {
          const ids = rows
            .filter((m) => m.round === round)
            .flatMap((m) => [m.regAId, m.regBId]);
          expect(new Set(ids).size).toBe(ids.length);
        }
      },
    );
  it("publica las fichas indexables en el dominio configurado y protege la demo",async()=>{vi.stubEnv("SITE_ORIGIN","https://circuito.example.test");vi.stubEnv("FASE1_CREATOR_DEMO","0");try{const urls=(await sitemap()).map(x=>x.url);expect(urls).toContain("https://circuito.example.test/counter-strike-2/torneos/gsl-semanal");expect(urls.some(u=>u.includes("/cuenta")||u.includes("/admin"))).toBe(false);expect(pageMeta("Club","Trayectoria","/clubes/korvax").alternates?.canonical).toBe("https://circuito.example.test/clubes/korvax");vi.stubEnv("FASE1_CREATOR_DEMO","1");expect(await sitemap()).toEqual([]);expect(robots().rules).toMatchObject({disallow:"/"})}finally{vi.unstubAllEnvs()}});
  it("KEKO identifica doce consultas informativas y deriva incidencias o dudas sin fuente", async () => {
    const faq = await db
      .select()
      .from(s.supportFaq)
      .where(eq(s.supportFaq.published, true));
    const examples = [
      ["descargar overlay OBS", "media kit"],
      ["quiero banear un mapa", "veto"],
      ["cuántas reservas hay", "suplentes"],
      ["ver stream en directo", "retransmisión"],
      ["cómo verificar canal", "verifico"],
      ["acordar un horario", "fecha"],
      ["cómo aplicar a un club", "solicito"],
      ["inscribir nuestro equipo", "inscribo"],
      ["qué significa bo3", "BO3"],
      ["confirmar presencia", "check-in"],
      ["dónde descargo el kit", "media kit"],
      ["turno de vetos en CS2", "veto"],
      ["no puedo hacer check-in", null],
      ["reclamo el resultado", null],
      ["hay acoso en el chat", null],
      ["quién paga el viaje", null],
      ["error de OBS", null],
      ["hola", null],
    ];
    for (const [q, wanted] of examples) {
      const result = helpAnswer(q!, faq);
      if (wanted) expect(result?.question, q!).toContain(wanted);
      else expect(result, q!).toBeNull();
    }
  });
  it("muestra Twitch solo durante una emisión del circuito", async () => {
    const [game] = await db
      .select()
      .from(s.games)
      .where(eq(s.games.slug, "valorant"));
    const [channel] = await db
      .insert(s.broadcasts)
      .values({
        label: "Canal local",
        automatic: true,
        channel: "https://www.twitch.tv/ejemplo",
        gameId: game.id,
        liveUntil: new Date(0),
      })
      .returning();
    const fetcher = vi
      .fn()
      .mockResolvedValueOnce(
        Response.json({ access_token: "demo", expires_in: 60 }),
      )
      .mockResolvedValueOnce(
        Response.json({
          data: [{ user_login: "ejemplo", game_name: "VALORANT" }],
        }),
      )
      .mockResolvedValueOnce(
        Response.json({ access_token: "demo", expires_in: 60 }),
      )
      .mockResolvedValueOnce(
        Response.json({
          data: [{ user_login: "ejemplo", game_name: "League of Legends" }],
        }),
      );
    vi.stubEnv("TWITCH_CLIENT_ID", "local");
    vi.stubEnv("TWITCH_CLIENT_SECRET", "local");
    vi.stubGlobal("fetch", fetcher);
    try {
      expect(await syncChannels(db)).toBe(1);
      await new Promise((r) => setTimeout(r, 3));
      expect(await syncChannels(db)).toBe(0);
      const [b] = await db
        .select()
        .from(s.broadcasts)
        .where(eq(s.broadcasts.id, channel.id));
      expect(+b.liveUntil).toBeLessThanOrEqual(Date.now());
    } finally {
      vi.unstubAllGlobals();
      vi.unstubAllEnvs();
    }
  });
  it("entrega el contacto al correo registrado una sola vez con transporte simulado", async () => {
    const [club] = await db
      .select()
      .from(s.clubs)
      .where(eq(s.clubs.slug, "melilla-titans"));
    await db
      .insert(s.clubApplications)
      .values({
        clubId: club.id,
        email: "aspirante@example.test",
        name: "Prueba",
        message: "Solicito entrar al club.",
      });
    const transport = vi.fn(async () => new Response("{}", { status: 200 }));
    vi.stubEnv("RESEND_API_KEY", "test");
    vi.stubEnv("CLUB_MAIL_FROM", "demo@example.test");
    vi.stubGlobal("fetch", transport);
    try {
      expect(await deliverClubMail(db)).toBe(1);
      expect(await deliverClubMail(db)).toBe(0);
      expect(transport).toHaveBeenCalledTimes(1);
      expect(JSON.stringify(transport.mock.calls)).toContain(
        "melilla.cs@copa.test",
      );
    } finally {
      vi.unstubAllGlobals();
      vi.unstubAllEnvs();
    }
  });
});
