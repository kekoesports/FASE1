import type { serverRooms } from "@/db/schema";

type Reading = Pick<
  typeof serverRooms.$inferSelect,
  "state" | "observed" | "online"
>;

// The host polls every five seconds. A missing sample is not a forfeit.
export function hostPresence(r: Reading, status: string, now: number) {
  const historical = status === "official" || status === "review";
  const stale =
    r.state === "ready" && (!r.observed || now - +r.observed > 45000);
  const label =
    status === "official"
      ? "Partido finalizado"
      : status === "review"
        ? "En revisión arbitral"
        : stale
          ? "Sin señal reciente del servidor · esperando actualización"
          : r.online.length < 10
            ? "Faltan titulares · esperando reconexión"
            : "Diez titulares presentes · en juego";
  return { label, lastKnown: historical || stale };
}
