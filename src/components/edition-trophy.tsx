"use client";
import { useState } from "react";
// A lathed faceted mesh, projected into the page without a WebGL dependency.
export function EditionTrophy({
  name,
  edition,
  interactive = false,
}: {
  name: string;
  edition: number;
  interactive?: boolean;
}) {
  const [angle, rotate] = useState(0);
  const seed = Array.from(name).reduce(
    (n, c) => (Math.imul(n, 31) + c.charCodeAt(0)) >>> 0,
    edition,
  );
  const sides = 6 + (seed % 7),
    hue = 27 + (seed % 32),
    offset = (seed % 80) / 100 + angle;
  const orbital = /órbita|bruma|luna|medianoche/i.test(name);
  const rings = [
    [7, 25],
    [15, 30],
    [21, 16],
    [27, 7],
    [40, 6],
    [49, 14],
    [65, orbital ? 32 : 24],
    [77, 30],
    [88, orbital ? 15 : 38],
  ];
  const faces = [];
  for (let i = 0; i < sides; i++) {
    const a = (i / sides) * 2 * Math.PI + offset,
      b = a + (2 * Math.PI) / sides;
    for (let j = 0; j < rings.length - 1; j++) {
      const corners = [
        [a, j],
        [b, j],
        [b, j + 1],
        [a, j + 1],
      ].map(([angle, k]) => {
        const [y, r] = rings[k];
        return [55 + Math.cos(angle) * r, 103 - y + Math.sin(angle) * r * 0.21];
      });
      const depth = Math.sin((a + b) / 2);
      faces.push({
        depth,
        key: i + "-" + j,
        points: corners.map((p) => p.join(",")).join(" "),
        color:
          "hsl(" +
          hue +
          " 65% " +
          (30 + 24 * (1 + Math.cos(a - 1.1)) + j * 0.8) +
          "%)",
      });
    }
  }
  const sculpture = (
    <svg
      className="edition-trophy"
      viewBox="0 0 110 116"
      role="img"
      aria-label={"Trofeo de " + name}
    >
      <ellipse cx="55" cy="104" rx="31" ry="4" fill="#0b1215" />
      {faces
        .sort((a, b) => a.depth - b.depth)
        .map((f) => (
          <polygon key={f.key} points={f.points} fill={f.color} />
        ))}
      {/órbita|luna|medianoche/i.test(name) ? (
        <ellipse
          cx="55"
          cy="33"
          rx="40"
          ry="9"
          transform="rotate(-18 55 33)"
          fill="none"
          stroke="#ffeba3"
          strokeWidth="3"
        />
      ) : /umbral|arena/i.test(name) ? (
        <path
          d="M43 44V25L55 15L67 25V44L62 42V28L55 22L48 28V42Z"
          fill="#f6e8ae"
          stroke="#77592f"
        />
      ) : /horizonte/i.test(name) ? (
        <path
          d="M39 37Q55 12 71 37ZM37 40H73"
          fill="#ffedb6"
          stroke="#b48343"
          strokeWidth="2"
        />
      ) : /bruma/i.test(name) ? (
        <path
          d="M38 28Q48 22 56 28T73 27M35 35Q46 29 54 35T74 34"
          fill="none"
          stroke="#fff0bf"
          strokeWidth="3"
        />
      ) : null}
      <text x="55" y="99" textAnchor="middle" fontSize="6" fill="#fff2ce">
        F1 · {edition}
      </text>
    </svg>
  );
  return interactive ? (
    <button
      type="button"
      className="trophy-turn"
      aria-label={"Girar trofeo ↻ de " + name}
      onClick={() => rotate((a) => a + 0.43)}
    >
      {sculpture}
      <small>Girar trofeo ↻</small>
    </button>
  ) : (
    sculpture
  );
}
