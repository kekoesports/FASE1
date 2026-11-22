"use client";

import { usePathname, useSearchParams } from "next/navigation";
import Link from "next/link";
import { useState } from "react";

const grounds = { curvas: "Curvas de nivel", malla: "Malla en perspectiva", keko: "Órbita KEKO" };

export function TerrainPreview() {
  const search = useSearchParams();
  const path = usePathname();
  const [paused, setPaused] = useState(false);
  const current = search.get("fondo");
  if (!current || !Object.hasOwn(grounds, current)) return null;
  function url(ground?: string) {
    const params = new URLSearchParams(search.toString());
    if (ground) params.set("fondo", ground);
    else params.delete("fondo");
    return path + (params.size ? "?" + params.toString() : "");
  }
  return (
    <nav className="terrain-review" aria-label="Comparar fondos en local" data-ground={current} data-paused={paused}>
      <span>Prueba de fondo</span>
      {Object.entries(grounds).map(([id, name]) => (
        <Link key={id} href={url(id)} scroll={false} aria-current={id === current ? "page" : undefined}>{name}</Link>
      ))}
      {current === "keko" && <button className="terrain-motion" onClick={() => setPaused(!paused)}>{paused ? "Reanudar movimiento" : "Pausar movimiento"}</button>}
      <Link href={url()} scroll={false}>Salir de la prueba</Link>
    </nav>
  );
}
