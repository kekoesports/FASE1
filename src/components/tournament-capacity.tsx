"use client";

import { useState } from "react";

export function TournamentCapacity() {
  const [format, setFormat] = useState("single");
  const [slots, setSlots] = useState("8");
  const fixed = format !== "single";
  return (
    <>
      <label>
        Formato
        <select
          name="format"
          value={format}
          onChange={(event) => setFormat(event.target.value)}
        >
          <option value="single">Eliminación directa</option>
          <option value="gsl">GSL semanal · 4 clubes + final</option>
          <option value="groups">
            Grupo de liga semanal · 4 clubes + final
          </option>
        </select>
      </label>
      <label>
        Plazas
        <input
          type="number"
          name="slots"
          value={fixed ? "4" : slots}
          min={fixed ? 4 : 2}
          max={fixed ? 4 : 128}
          onChange={(event) => setSlots(event.target.value)}
          readOnly={fixed}
          required
        />
      </label>
      {fixed && <small>Este formato admite un grupo de cuatro clubes y una final.</small>}
    </>
  );
}
