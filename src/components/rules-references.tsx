const sources: Record<string, string[][]> = {
  valorant: [
    [
      "Circuito Tormenta 2026",
      "El veto se realiza sobre el pool competitivo activo. En FASE1 la edición identifica su reglamento y cada decisión de CS2 queda registrada en su sala.",
      "https://global-cdn.ggtech.gg/uploads/Normativa/mr6fgozdvv24q5jjb4",
    ],
    [
      "Spike Series",
      "Su plataforma remite al reglamento de cada torneo. En FASE1 la ficha enlaza la versión aplicable a la edición.",
      "https://spikeserieseu.es/terms",
    ],
    [
      "LVP Rising",
      "Publica reglamento, código de conducta y comunicados disciplinarios. En FASE1 se puede reclamar el resultado desde el partido y adjuntar pruebas.",
      "https://rising.lvp.global/normativa-y-comunicados/",
    ],
  ],
  "league-of-legends": [
    [
      "Circuito Tormenta 2026",
      "Acumula puntos de distintas pruebas en un ranking global. En FASE1 los puntos de temporada se publican por juego y las copas de comunidad pueden carecer de puntuación.",
      "https://global-cdn.ggtech.gg/uploads/Normativa/mmdzdewtsm6ut7grgh",
    ],
    [
      "Hextech Series 2026",
      "Detalla inscripción y acceso a la sala. En FASE1 el club inscribe una convocatoria y su capitanía confirma la asistencia.",
      "https://global-cdn.ggtech.gg/uploads/Normativa/mme05ui9pjlsenn3w5",
    ],
  ],
  "counter-strike-2": [
    [
      "ESEA League · FACEIT",
      "Los equipos pueden negociar el horario y disponen de una fecha por defecto. Nuestra variante elige la primera disponibilidad común de dos capitanías dentro de siete días. El grupo GSL de cuatro es un formato propio de esta edición.",
      "https://support.faceit.com/hc/en-us/articles/9732156430108-How-do-I-schedule-my-league-matches",
    ],
    [
      "OWN · circuito y clasificatorios FACEIT",
      "El organizador enlaza clasificatorios 5v5 y su canal de emisión. En FASE1 cada edición anuncia participantes, calendario y canal oficial en una misma ficha.",
      "https://www.openworldnow.com/cs2-spanish-circuit-by-winamax/",
    ],
    [
      "CS2 Spanish Circuit by Winamax · reglamento 2025",
      "El reglamento publicado contempla el 5v5 y las emisiones. FASE1 mantiene las autorizaciones y los patrocinadores vinculados a cada edición.",
      "https://www.openworldnow.com/wp-content/uploads/2025/04/NORMATIVA-5v5-CS2-SPANISH-CIRCUIT-by-WINAMAX.pdf",
    ],
  ],
};
export function RulesReferences({ game }: { game: string }) {
  return (
    <section className="feature-copy">
      <h2>Referencias de organización</h2>
              {["valorant","league-of-legends"].includes(game) && <p>FASE1 organiza esta competición de forma independiente. Riot Games no organiza ni patrocina esta edición.</p>}
      <p>
        Comparativa editorial. Para competir en FASE1 consulta la versión
        publicada arriba.
      </p>
      {sources[game]?.map(([name, body, url]) => (
        <details key={name}>
          <summary>{name}</summary>
          <p>{body}</p>
          <a href={url} className="link">
            Consultar fuente original ↗
          </a>
        </details>
      ))}
    </section>
  );
}
