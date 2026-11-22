"use client";

import { useState, type PointerEvent, type ReactNode } from "react";

const gestures = [
  { image: "/guia-inscripcion.webp", motion: "float" },
  { image: "/guia-equipo.webp", motion: "nod" },
  { image: "/guia-checkin.webp", motion: "hop" },
];

function followPointer(event: PointerEvent<HTMLDivElement>) {
  if (event.pointerType !== "mouse" || !window.matchMedia("(prefers-reduced-motion: no-preference)").matches) return;
  const stage = event.currentTarget;
  const rect = stage.getBoundingClientRect();
  if (!rect.width || !rect.height) return;
  const x = (event.clientX - rect.left) / rect.width - 0.5;
  const y = (event.clientY - rect.top) / rect.height - 0.5;
  stage.style.setProperty("--keko-yaw", x * 24 + "deg");
  stage.style.setProperty("--keko-pitch", -y * 12 + "deg");
}

export function HeroKeko({ slide, children }: {slide: number; children: ReactNode}) {
  const [taps, setTaps] = useState(0);
  const gesture = gestures[(slide + taps) % gestures.length];
  return (
    <div className="hero-stage" onPointerMove={followPointer} onPointerLeave={e => {
      e.currentTarget.style.removeProperty("--keko-yaw");
      e.currentTarget.style.removeProperty("--keko-pitch");
    }}>
      {children}
      <button type="button" className="hero-keko" aria-label="Cambiar la pose de KEKO" title="Cambiar la pose de KEKO" onClick={() => setTaps(t => t + 1)}>
        <span className="hero-keko-look">
          <img key={gesture.motion} data-motion={gesture.motion} src={gesture.image.replace(".webp","-320.webp")} alt="" draggable={false}/>
        </span>
      </button>
    </div>
  );
}
