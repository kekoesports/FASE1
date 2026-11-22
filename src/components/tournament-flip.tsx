import Link from "next/link";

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
  return (
    <article className={"match-card" + (t.feature ? " featured" : "")}>
      <Link
        href={t.href}
        className="event-card-link"
        aria-label={"Ficha de " + t.name}
      >
        <span className="card-flip">
          <span className="flip-front">
            <img src={t.image} alt="" />
            <span className="card-shade" />
            {(t.feature || /umbral/i.test(t.name)) && (
              <img className="card-guide" src="/guia-inscripcion.webp" alt="" />
            )}
            <span className="card-label">{t.label}</span>
            <strong>{t.name}</strong>
            <span className="card-date">
              <LocalTime iso={t.date} mode="datetime" />
            </span>
            <RotateCw size={15} />
          </span>
          <span className="flip-back">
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
        </span>
        <span className="event-card-foot">
          <span className="touch-count">
            {t.registered} / {t.slots} equipos
            <small>
              {t.checks} check-ins · {t.people} convocados
            </small>
          </span>{" "}
          <span>
            Ver torneo <ArrowUpRight size={15} />
          </span>
        </span>
      </Link>
    </article>
  );
}
