const TZ = process.env.EVENT_TZ ?? "Europe/Madrid";
export const fmtDate = (d: Date | null | undefined, opts: Intl.DateTimeFormatOptions = { day: "numeric", month: "short", year: "numeric" }) =>
  d ? new Intl.DateTimeFormat("es-ES", { timeZone: TZ, ...opts }).format(d) : "";
export const fmtDay = (d: Date) => fmtDate(d, { weekday: "short", day: "numeric", month: "short" });
export const fmtTime = (d: Date) => fmtDate(d, { hour: "2-digit", minute: "2-digit" });
export const fmtDateTime = (d: Date) => fmtDate(d, { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
export const placementLabel = (p: number) => p === 1 ? "Campeón" : p === 2 ? "Finalista" : p === 3 ? "Semifinal" : p === 5 ? "Cuartos" : `Top ${p}`;
export const knockoutRound = (round: number, rounds: number) =>
  round === rounds ? "Final" : round === rounds - 1 ? "Semifinal" : round === rounds - 2 ? "Cuartos de final" : `Ronda ${round}`;
