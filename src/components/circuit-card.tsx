"use client";

import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import type { PointerEvent } from "react";

const logos: Record<string, string> = {
  "rocket-league": "/games/rocket-league.webp",
  valorant: "/games/valorant.webp",
  "counter-strike-2": "/games/counter-strike-2.webp",
  "league-of-legends": "/games/league-of-legends.webp",
};

function lightCard(event: PointerEvent<HTMLLIElement>) {
  if (
    event.pointerType !== "mouse" ||
    !window.matchMedia(
      "(hover: hover) and (prefers-reduced-motion: no-preference)",
    ).matches
  )
    return;
  const card = event.currentTarget;
  const bounds = card.getBoundingClientRect();
  const x = (event.clientX - bounds.left) / bounds.width;
  const y = (event.clientY - bounds.top) / bounds.height;
  card.style.setProperty("--tilt-x", (0.5 - y) * 6 + "deg");
  card.style.setProperty("--tilt-y", (x - 0.5) * 8 + "deg");
  card.style.setProperty("--beam-x", x * 100 + "%");
  card.style.setProperty("--beam-y", y * 100 + "%");
}

export function CircuitCard({
  slug,
  name,
  short,
  availability,
}: {
  slug: string;
  name: string;
  short: string;
  availability: string;
}) {
  return (
    <li
      className="circuit"
      data-game={slug}
      onPointerMove={lightCard}
      onPointerLeave={(e) => {
        for (const property of ["--tilt-x", "--tilt-y", "--beam-x", "--beam-y"])
          e.currentTarget.style.removeProperty(property);
      }}
    >
      <Link href={"/" + slug} >
        <div className="circuit-stage">
          {logos[slug] ? (
            <img
              alt=""
              src={logos[slug]}
              width={330}
              height={120}
              draggable={false}
            />
          ) : (
            <b>{short}</b>
          )}
        </div>
        <div className="circuit-info">
          <div>
            <h2>{name}</h2>
            <p>{availability}</p>
          </div>
          <ArrowUpRight
            className="circuit-arrow"
            aria-hidden="true"
            size={23}
          />
        </div>
      </Link>
    </li>
  );
}
