"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowRight } from "lucide-react";

const steps = [
  {
    name: "Cuenta",
    title: "Crea tu perfil de jugador",
    body: "Elige tu nick y el juego con el que vas a competir.",
    href: "/alta",
    action: "Crear cuenta",
  },
  {
    name: "Equipo",
    title: "Reúne a tus cinco titulares",
    body: "Crea un club y comparte el código de invitación, o únete al de tu capitán.",
    href: "/equipo",
    action: "Ir a mi equipo",
  },
  {
    name: "Inscripción",
    title: "Reserva plaza en el torneo",
    body: "El capitán abre la ficha del torneo, elige cinco titulares de su equipo y confirma la inscripción.",
    href: "#circuitos",
    action: "Explorar los circuitos",
  },
  {
    name: "Check-in",
    title: "Confirma que tu equipo juega",
    body: "Cuando se abra el check-in, el capitán confirma la asistencia en Mi equipo. Después se publica el cuadro.",
    href: "/equipo",
    action: "Ver mi inscripción",
  },
];

export function CircuitGuide() {
  const [selected, setSelected] = useState(0);
  const step = steps[selected];
  return (
    <section
      id="guia"
      className="circuit-guide"
      data-step={selected}
      aria-labelledby="guide-title"
    >
      <div className="guide-art" aria-hidden="true">
        <img
          src="/guia-fase1.webp"
          alt=""
          width={360}
          height={390}
          loading="lazy"
        />
      </div>
      <div className="guide-copy">
        <p className="overline">Guía de competición</p>
        <h2 id="guide-title">
          Tu primer torneo<i>.</i>
        </h2>
        <div
          className="guide-steps"
          role="group"
          aria-label="Pasos para participar"
        >
          {steps.map((s, i) => (
            <button
              type="button"
              aria-pressed={selected === i}
              aria-controls="guide-detail"
              key={s.name}
              onClick={() => setSelected(i)}
            >
              <span>0{i + 1}</span> {s.name}
            </button>
          ))}
        </div>
        <div id="guide-detail" aria-live="polite">
          <h3>{step.title}</h3>
          <p>{step.body}</p>
        </div>
        <Link className="guide-action" href={step.href}>
          {step.action} <ArrowRight size={16} />
        </Link>
      </div>
    </section>
  );
}
