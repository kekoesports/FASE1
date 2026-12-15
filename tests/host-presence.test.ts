import { expect, it } from "vitest";
import { hostPresence } from "../src/lib/host-presence";

it("distingue una baja individual, pérdida de señal y recuperación sin cambiar el resultado", () => {
  const r = {
    state: "ready",
    observed: new Date(0),
    online: Array.from({ length: 10 }, (_, i) => String(i)),
  };
  expect(hostPresence(r, "live", 45000).label).toContain("Diez");
  expect(
    hostPresence({ ...r, online: r.online.slice(1) }, "live", 15000).label,
  ).toContain("reconexión");
  expect(hostPresence(r, "live", 45001).lastKnown).toBe(true);
  expect(hostPresence({ ...r, observed: null }, "live", 0).label).toContain(
    "Sin señal",
  );
  expect(
    hostPresence({ ...r, observed: new Date(46000) }, "live", 46001).lastKnown,
  ).toBe(false);
  expect(hostPresence(r, "review", 50000).label).toContain("revisión");
  expect(hostPresence(r, "official", 100).label).toContain("finalizado");
});
