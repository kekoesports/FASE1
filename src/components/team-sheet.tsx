"use client";
import { useState, type ReactNode } from "react";
import { ClubBadge } from "./ui";
import { PlayerPortrait } from "./player-portrait";

type Member = {
  id: number;
  nick: string;
  portrait: string | null;
  selected: boolean;
};
export function TeamSheet({
  name,
  tag,
  slug,
  members,
  tacticalAvatar,
  confirmed,
  editable,
  children,
  update,
}: {
  name: string;
  tag: string;
  slug: string;
  members: Member[];
  confirmed: boolean;
  tacticalAvatar?: string;
  editable: boolean;
  children: ReactNode;
  update: (f: FormData) => Promise<void>;
}) {
  const [picked, setPicked] = useState(
    members.filter((p) => p.selected).map((p) => p.id),
  );
  return (
    <form className="team-sheet" action={update}>
      {children}
      <header>
        <ClubBadge tag={tag} slug={slug} size={44} />
        <div>
          <small>
            {confirmed ? "Quinteto confirmado" : "Quinteto provisional"}
          </small>
          <h3>{name}</h3>
        </div>
      </header>
      <div className="team-players">
        {members.map((p) => {
          const active = picked.includes(p.id);
          return (
            <label key={p.id} data-picked={active}>
              {editable && (
                <input
                  type="checkbox"
                  name="choice"
                  value={p.id}
                  checked={active}
                  onChange={() =>
                    setPicked((ids) =>
                      active ? ids.filter((id) => id !== p.id) : [...ids, p.id],
                    )
                  }
                />
              )}
              <PlayerPortrait
                nick={p.nick}
                src={p.portrait || tacticalAvatar}
                size={40}
              />
              <strong>{p.nick}</strong>
              <small>{active ? "Titular" : "Reserva"}</small>
            </label>
          );
        })}
      </div>
      <footer>
        <span aria-live="polite">{picked.length}/5 titulares</span>
        {editable && (
          <button className="cta" disabled={picked.length !== 5}>
            Confirmar cinco
          </button>
        )}
      </footer>
    </form>
  );
}
