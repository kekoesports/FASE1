"use client";
import { useState, useTransition } from "react";
import { rateHelp } from "@/app/soporte/valorar";
export function HelpRating({ id }: { id: number }) {
  const [pending, start] = useTransition(),
    [decision, setDecision] = useState<boolean | null>(null),
    [error, setError] = useState(false);
  function vote(value: boolean) {
    start(async () => {
      try {
        if (!(await rateHelp(id, value))) throw Error();
        setDecision(value);
        setError(false);
      } catch {
        setError(true);
      }
    });
  }
  return (
    <div className="keko-rating" role="group" aria-label="Valorar respuesta">
      <small>¿Ha resuelto tu duda? Al votar se guarda una <a href="/cookies">cookie de valoración</a>.</small>
      <div>
        {[true, false].map((v) => (
          <button
            type="button"
            disabled={pending}
            aria-pressed={decision === v}
            onClick={() => vote(v)}
            key={String(v)}
          >
            {v ? "Sí, resuelta" : "Necesito más ayuda"}
          </button>
        ))}
      </div>
      {decision !== null && (
        <small role="status">
          {decision
            ? "Valoración guardada."
            : "Valoración guardada. Puedes contactar con organización."}
        </small>
      )}
      {error && (
        <small role="alert">No se pudo guardar. Inténtalo de nuevo.</small>
      )}
    </div>
  );
}
