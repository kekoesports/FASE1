"use client";

import Link from "next/link";
import { useState, type PointerEvent } from "react";
import { ArrowRight } from "lucide-react";

const steps = [
  {
    name: "Cuenta",
    title: "Presenta tu club",
    body: "Registra el club y su responsable para que organización revise la solicitud.",
    href: "/alta",
    action: "Registrar club",
  },
  {
    name: "Equipo",
    title: "Reúne a tus cinco titulares",
    body: "Una vez admitido, invita a cada jugador desde Mi equipo con su correo. Cada enlace activa una cuenta de la plantilla.",
    href: "/equipo",
    action: "Ir a mi equipo",
  },
  {
    name: "Inscripción",
    title: "Reserva plaza en el torneo",
    body: "Con el club admitido, el capitán abre la ficha del torneo, elige cinco titulares de su equipo y confirma la inscripción.",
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

const poses = [
  "/guia-fase1.webp",
  "/guia-equipo.webp",
  "/guia-inscripcion.webp",
  "/guia-checkin.webp",
];
function trackPointer(event: PointerEvent<HTMLElement>) {
  if (
    event.pointerType !== "mouse" ||
    !window.matchMedia(
      "(pointer: fine) and (prefers-reduced-motion: no-preference)",
    ).matches
  )
    return;
  const el = event.currentTarget,
    rect = el.getBoundingClientRect();
  const x = (event.clientX - rect.left) / rect.width - 0.5,
    y = (event.clientY - rect.top) / rect.height - 0.5;
  el.style.setProperty("--look-x", x * 18 + "px");
  el.style.setProperty("--look-y", y * 12 + "px");
  el.style.setProperty("--look-roll", x * 6 + "deg");
}
export function CircuitGuide() {
  const [selected, setSelected] = useState(0);
  const step = steps[selected];
  return (
    <section
      id="guia"
      className="circuit-guide"
      data-step={selected}
      onPointerMove={trackPointer}
      onPointerLeave={(e) => {
        for (const key of ["--look-x", "--look-y", "--look-roll"])
          e.currentTarget.style.removeProperty(key);
      }}
      aria-labelledby="guide-title"
    >
      <div className="guide-art" aria-hidden="true">
        <img
          src={poses[selected]}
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
