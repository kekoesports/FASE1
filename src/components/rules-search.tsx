"use client";
import { useState } from "react";

export function RulesSearch({ sections }: { sections: { title: string; body: string }[] }) {
  const [q, setQ] = useState("");
  const hits = q.trim().length > 1 ? sections.map((s, i) => ({ ...s, i })).filter((s) => (s.title + " " + s.body).toLowerCase().includes(q.toLowerCase())) : [];
  return (
    <div className="flex flex-col gap-2">
      <label htmlFor="buscar-normativa" className="text-sm text-muted">Buscar en la normativa</label>
      <input id="buscar-normativa" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Ej.: pausa, suplente…"
        className="min-h-11 rounded-lg border border-line bg-surface px-3 text-ink placeholder:text-muted" />
      {q.trim().length > 1 && (
        <ul className="m-0 list-none p-0 text-sm" aria-live="polite">
          {hits.length ? hits.map((h) => <li key={h.i}><a href={`#art-${h.i + 1}`} className="link">Art. {h.i + 1} · {h.title}</a></li>) : <li className="text-muted">Sin resultados</li>}
        </ul>
      )}
    </div>
  );
}
