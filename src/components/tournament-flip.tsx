"use client";
import Link from "next/link";
import { useState } from "react";
import { LocalTime } from "./local-time";
import { RotateCw, ArrowUpRight } from "lucide-react";
type Info = {
  entrants: string[];
  name: string;
  date: string;
  label: string;
  game: string;
  href: string;
  format: string;
  registered: number;
  slots: number;
  checks: number;
  people: number;
  feature: boolean;
  image: string;
};
export function TournamentFlip({ t }: { t: Info }) {
  const [back, setBack] = useState(false);
  return (
    <article
      className={"match-card" + (t.feature ? " featured" : "")}
      data-back={back}
    >
      <button
        className="card-flip"
        type="button"
        aria-label={
          (back ? "Ver portada de " : "Ver convocatoria de ") + t.name
        }
        aria-pressed={back}
        onClick={() => setBack(!back)}
      >
        <span className="flip-front" aria-hidden={back}>
          <img src={t.image} alt="" />
          <span className="card-shade" />
          <span className="card-label">{t.label}</span>
          <strong>{t.name}</strong>
          <span className="card-date">
            <LocalTime iso={t.date} mode="datetime" />
          </span>
          <RotateCw size={15} />
        </span>
        <span className="flip-back" aria-hidden={!back}>
          <small>{t.format}</small>
          <strong>{t.name}</strong>
          <span>
            {t.registered} / {t.slots} equipos
          </span>
          <span>
            {t.checks} con check-in · {t.people} convocados
          </span>
          <span className="card-entrants">
            {t.entrants.slice(0, 3).join(" · ")}
            {t.entrants.length > 3
              ? " y " + (t.entrants.length - 3) + " más"
              : ""}
          </span>
          <RotateCw size={15} />
        </span>
      </button>
      <Link href={t.href}>
        Ficha de {t.name}
        <ArrowUpRight size={15} />
      </Link>
    </article>
  );
}
