function plain(input: string) {
  return input
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/check[ -]?in/g, "checkin")
    .replace(/[^a-z0-9 ]/g, " ")
    .trim();
}
const aliases: Record<string, string> = {
  kekocoins:"recompensas", kekos:"recompensas", canjear:"canje", canjes:"canje", sugerencia:"feedback", sugerencias:"feedback", trabajar:"colaborar", patrocinadores:"patrocinar",
  scrims:"scrim", pracc:"scrim", matchmaking:"scrim", firmas:"firma", registrarse:"registro", registrarme:"registro",
  vacantes: "vacante",
  patrocinio: "patrocinar",
  stream: "retransmision",
  streaming: "retransmision",
  emision: "retransmision",
  directos: "directo",
  retransmitir: "retransmision",
  overlay: "obs",
  overlays: "obs",
  recursos: "kit",
  banear: "veto",
  vetar: "veto",
  vetos: "veto",
  mapa: "mapas",
  ban: "veto",
  reservas: "suplentes",
  reserva: "suplentes",
  suplente: "suplentes",
  dia: "fecha",
  fechas: "fecha",
  horario: "fecha",
  disponibilidad: "fecha",
  verificar: "verifico",
  verificacion: "verifico",
  inscribir: "inscribo",
  inscripcion: "inscribo",
  apuntar: "inscribo",
  presencia: "checkin",
  plazo: "cierra",
  vence: "cierra",
  aplicar: "solicito",
  solicitud: "solicito",
  candidatura: "solicito",
};
const stop = new Set(
  "quien que como cuando donde los las por para una uno este esta hago hace puedo torneo quiero tengo con mis del por favor cuantos desde nuestro nuestra hay ver juego".split(
    " ",
  ),
);
function terms(s: string) {
  return new Set(
    plain(s)
      .split(/ +/)
      .filter((t) => t.length > 2 && !stop.has(t))
      .map((t) => aliases[t] ?? t),
  );
}
export function helpAnswer<T extends { question: string }>(
  asked: string,
  faq: T[],
): T | null {
  const q = plain(asked);
  if (
    !q ||
    /\b(robado|hackead\w*|suplanta\w*|faltan (?:mis )?(?:kekos|recompensas)|quien (?:gano|perdio)|(?:kekos|puntos) (?:me quedan|me faltan|tengo)|mi (?:saldo actual|ultimo resultado))\b/.test(q) ||
    /\b(no (puedo|funciona|me deja|aparece)|error|bug|insulto\w*|acoso|amenaza\w*|trampa\w*|reclam\w*|sancion\w*|fraude|discrimina\w*|urgente|no (he recibido|recibi|me llega|se acredita|me han dado)|faltan puntos)\b/.test(
      q,
    )
  )
    return null;
  const exact = faq.find((a) => plain(a.question) === q);
  if (exact) return exact;
  const tokens = terms(q),
    important = new Set(
      "scrim firma registro vacante espera 1v1 patrocinar bo3 checkin kit obs recompensas canje feedback colaborar veto suplentes retransmision verifico fecha inscribo solicito".split(
        " ",
      ),
    );
  if (/\b(invita|invitarme|invitacion)\b/.test(q) && /\b(equipo|club|jugador)\b/.test(q)) tokens.add("registro");
  if (/\b(entrenar|practicar)\b/.test(q) && /\b(otro club|otro equipo|contra un rival)\b/.test(q)) tokens.add("scrim");
  if (/\b(equipo|plantilla) (?:ya )?esta list[oa]\b/.test(q)) tokens.add("checkin");
  const ranked = faq
    .map((a) => ({
      a,
      score: [...terms(a.question)].reduce(
        (n, t) => n + (tokens.has(t) ? (important.has(t) ? 3 : 1) : 0),
        0,
      ),
    }))
    .sort((a, b) => b.score - a.score);
  return ranked[0]?.score >= 2 && ranked[0].score !== (ranked[1]?.score ?? 0)
    ? ranked[0].a
    : null;
}
