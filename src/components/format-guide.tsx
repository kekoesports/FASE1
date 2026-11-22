const formats = [
  [
    "Eliminación directa",
    "Disponible",
    "Quien pierde una serie queda eliminado. Con cuatro clubes hay dos semifinales y una final. Si faltan rivales, las mejores semillas pueden avanzar con pase directo.",
    "Al cerrar el check-in, revisa el orden de las semillas y la duración de las series.",
  ],
  [
    "Doble eliminación",
    "Pendiente de desarrollo",
    "La primera derrota envía al equipo al cuadro inferior. La segunda lo elimina. Los ganadores de los dos cuadros se enfrentan en la gran final.",
    "Define en las bases si se juega una sola final o si la primera derrota del invicto obliga a jugar una segunda serie.",
  ],
  [
    "Grupos GSL",
    "Pendiente de desarrollo",
    "En un grupo clásico de cuatro hay cinco series. Tras dos aperturas, los ganadores se enfrentan por la primera plaza. Los perdedores juegan por seguir vivos. Los dos equipos con una victoria y una derrota disputan la segunda plaza.",
    "Reserva cinco turnos de partido por grupo, con dos aperturas que pueden jugarse en paralelo. Decide cómo se cruzan los dos clasificados con otros grupos.",
  ],
  [
    "Sistema suizo",
    "Pendiente de desarrollo",
    "Cada ronda empareja equipos con balance similar, evitando repetir rival cuando es posible. Los cruces de la siguiente ronda dependen de los resultados anteriores.",
    "Publica número de rondas o umbrales de clasificación, desempates y política de pases libres. Por ejemplo, en un suizo de 16 equipos se puede avanzar al llegar a tres victorias y salir al llegar a tres derrotas.",
  ],
  [
    "Liga de todos contra todos",
    "Pendiente de desarrollo",
    "Cada equipo juega contra todos los demás. A una vuelta, cuatro clubes disputan seis series. A dos vueltas, doce.",
    "Fija las vueltas, la puntuación por serie y los desempates antes de abrir inscripciones.",
  ],
];
export function FormatGuide() {
  return (
    <section aria-labelledby="formatos" className="crm-sheet">
      <h2 id="formatos">Formatos de competición</h2>
      <p>
        El formato determina el siguiente rival. BO1, BO3 y BO5 indican cuántos
        mapas o partidas hacen falta para ganar una serie: uno, dos o tres,
        respectivamente.
      </p>
      {formats.map(([name, status, description, admin], i) => (
        <details className="format-guide-row" key={name} open={i === 0}>
          <summary>
            <strong>{name}</strong>
            <small>{status}</small>
          </summary>
          <p>{description}</p>
          <p>
            <b>Al organizarlo</b> · {admin}
          </p>
        </details>
      ))}
    </section>
  );
}
