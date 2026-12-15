import { describe, it, expect } from "vitest";
import { attendance, mapCode, matchConfig } from "@/lib/cs2-host";
import { participation } from "@/lib/kekos";
import type { serverRooms } from "@/db/schema";
const limit = new Date("2030-01-01T12:15:00Z");
const a = Array.from({ length: 5 }, (_, i) =>
    String(76561198000000000n + BigInt(i)),
  ),
  b = Array.from({ length: 5 }, (_, i) =>
    String(76561198000000010n + BigInt(i)),
  );
const room: typeof serverRooms.$inferSelect = {
  matchId: 1,
  address: "192.0.2.1:27015",
  lease: "demo",
  teamA: a,
  teamB: b,
  maps: ["de_dust2", "de_inferno", "de_nuke"],
  activeMap: null,
  online: [],
  state: "joining",
  deadline: limit,
  observed: new Date(+limit - 5000),
  demo: true,
};
describe("Asistencia del quinteto", () => {
  it.each([
    ["ready", [...a, ...b]],
    ["forfeit_a", [...a.slice(1), ...b]],
    ["forfeit_b", [...a, ...b.slice(1), a[0], "espectador"]],
    ["review", [...a.slice(1), ...b.slice(1)]],
  ] as const)("resuelve %s al vencer los quince minutos", (state, ids) =>
    expect(attendance(room, [...ids], limit)).toBe(state),
  );
  it("espera mientras queda tiempo", () =>
    expect(attendance(room, a, new Date(+limit - 1000))).toBe("joining"));
  it("deriva la pérdida de telemetría y una plantilla inválida", () => {
    expect(
      attendance({ ...room, observed: new Date(+limit - 60000) }, a, limit),
    ).toBe("review");
    expect(attendance({ ...room, teamB: a }, a, limit)).toBe("review");
  });
  it("entrega la selección del cuadro a MatchZy", () => {
    expect(mapCode("Dust II")).toBe("de_dust2");
    expect(matchConfig(room)).toMatchObject({
      maplist: room.maps,
      team2: { players: b },
      skip_veto: true,
      num_maps: 3,
      min_players_to_ready: 5,
    });
  });
});
it("reconoce los umbrales estrictos sin multiplicar puntos por ganar", () => {
  expect(participation(10, 10, 1, false)).toMatchObject({
    badges: ["Debut en el circuito", "Primer quinteto"],
    earned: 70,
  });
  expect(participation(11, 11, 2, true).badges).toHaveLength(6);
});
