"use client";
import { useState } from "react";
type F = {
  question: string;
  answer: string;
  source: string;
  scope: string;
  revision: number;
  id: number;
  published: boolean;
};
export function FaqForm({
  action,
  scopes,
  items,
}: {
  action: (f: FormData) => Promise<void>;
  scopes: { id: string; name: string }[];
  items: F[];
}) {
  const empty = {
    question: "",
    answer: "",
    scope: "global",
    source: "/normativa-general",
  };
  const [f, set] = useState(empty);
  return (
    <form action={action} className="op-form">
      <label>
        Editar o recuperar versión
        <select
          defaultValue=""
          onChange={(e) =>
            set(items.find((i) => i.id === Number(e.target.value)) ?? empty)
          }
        >
          <option value="">Nueva pregunta</option>
          {items.map((i) => (
            <option key={i.id} value={i.id}>
              {i.question} · {i.scope} · v{i.revision} ·{" "}
              {i.published ? "Publicada" : "Borrador o anterior"}
            </option>
          ))}
        </select>
      </label>
      <label>
        Ámbito
        <select
          name="scope"
          value={f.scope}
          onChange={(e) => set({ ...f, scope: e.target.value })}
        >
          {scopes.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>
      </label>
      <label>
        Pregunta
        <input
          name="question"
          required
          value={f.question}
          onChange={(e) => set({ ...f, question: e.target.value })}
        />
      </label>
      <label>
        Respuesta
        <textarea
          name="answer"
          required
          value={f.answer}
          onChange={(e) => set({ ...f, answer: e.target.value })}
        />
      </label>
      <label>
        Fuente dentro de FASE1
        <input
          name="source"
          required
          value={f.source}
          onChange={(e) => set({ ...f, source: e.target.value })}
        />
      </label>
      <details className="crm-preview">
        <summary>Vista previa de la respuesta</summary>
        <article className="crm-editorial">
          <h3>{f.question}</h3>
          <p>{f.answer}</p>
          <small>{f.source}</small>
        </article>
      </details>
      <label>
        <input type="checkbox" name="publish" /> He revisado esta versión y
        quiero publicarla
      </label>
      <button className="cta">Guardar versión</button>
    </form>
  );
}
