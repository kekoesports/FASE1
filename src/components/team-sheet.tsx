"use client";
import { useState } from "react";
import { PlayerPortrait } from "./player-portrait";
import { updateMatchPrep } from "./match-preparation-action";

type Member = {
  id: number;
  nick: string;
  portrait: string | null;
  selected: boolean;
};
export function TeamSheet({
  id,
  reg,
  version,
  members,
  candidates,
  initialCoach,
}: {
  id: number;
  reg: number;
  version: number;
  members: Member[];
  candidates: { id: number; nick: string }[];
  initialCoach: number | null;
}) {
  const [picked, setPicked] = useState(
    members.filter((p) => p.selected).map((p) => p.id),
  );
  const [coach, setCoach] = useState(initialCoach?.toString() ?? "");
  return (
    <form action={updateMatchPrep} className="fixture-picker">
      <input type="hidden" name="op" value="lineup" />
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="reg" value={reg} />
      <input type="hidden" name="version" value={version} />
      <fieldset>
        <legend>Elige tus cinco titulares</legend>
        {members.map((p) => {
          const active = picked.includes(p.id);
          const coaching = coach === String(p.id);
          return (
            <label key={p.id} data-active={active}>
              <input
                type="checkbox"
                name="choice"
                value={p.id}
                checked={active}
                disabled={coaching}
                onChange={() =>
                  setPicked((ids) =>
                    active ? ids.filter((id) => id !== p.id) : [...ids, p.id],
                  )
                }
              />
              <PlayerPortrait nick={p.nick} src={p.portrait} size={34} />
              <b>{p.nick}</b>
              <small>
                {coaching ? "Coach" : active ? "Titular" : "Suplente"}
              </small>
            </label>
          );
        })}
      </fieldset>
      <label className="coach-select">
        Coach del partido
        <select
          name="coach"
          value={coach}
          onChange={(e) => setCoach(e.target.value)}
        >
          <option value="">Sin coach</option>
          {candidates
            .filter((p) => !picked.includes(p.id))
            .map((p) => (
              <option key={p.id} value={p.id}>
                {p.nick}
              </option>
            ))}
        </select>
      </label>
      <footer>
        <span aria-live="polite">
          {picked.length}/5 titulares ·{" "}
          {
            members.filter(
              (p) => !picked.includes(p.id) && String(p.id) !== coach,
            ).length
          }{" "}
          suplentes
        </span>
        <button className="cta" disabled={picked.length !== 5}>
          Confirmar cinco
        </button>
      </footer>
    </form>
  );
}
