"use client";
import { useEffect, useState, type ReactNode } from "react";
import {
  ChevronLeft,
  ChevronRight,
  ArrowUpRight,
  Pause,
  Play,
} from "lucide-react";
import Link from "next/link";
type Banner = {
  id: number;
  title: string;
  description: string;
  label: string;
  href: string;
  artwork: string;
};
export function HomeCarousel({
  children,
  banners,
  firstTitle,
}: {
  children: ReactNode;
  banners: Banner[];
  firstTitle: string;
}) {
  const [index, setIndex] = useState(0);
  const count = banners.length + 1;
  const [paused, setPaused] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [reduced, setReduced] = useState(true);
  const [hidden, setHidden] = useState(true);
  useEffect(() => {
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const syncMotion = () => setReduced(motion.matches);
    const syncVisibility = () => setHidden(document.hidden);
    syncMotion();
    syncVisibility();
    motion.addEventListener("change", syncMotion);
    document.addEventListener("visibilitychange", syncVisibility);
    return () => {
      motion.removeEventListener("change", syncMotion);
      document.removeEventListener("visibilitychange", syncVisibility);
    };
  }, []);
  const playing = count > 1 && !paused && !reduced && !hidden && !hovered;
  useEffect(() => {
    if (!playing) return;
    const timer = window.setTimeout(
      () => setIndex((i) => (i + 1) % count),
      7000,
    );
    return () => window.clearTimeout(timer);
  }, [playing, count, index]);
  const current = banners[index - 1];
  const move = (n: number) => setIndex((n + count) % count);
  return (
    <section
      className="home-carousel"
      onPointerEnter={(e) => setHovered(e.pointerType === "mouse")}
      onPointerLeave={() => setHovered(false)}
      onFocusCapture={(e) => {
        if (!(e.target as Element).closest(".rotation-toggle")) setPaused(true);
      }}
      aria-label="Destacados de portada"
      aria-roledescription="carrusel"
    >
      {current ? (
        <article
          key={current.id}
          className="arena-hero campaign-slide"
          style={{
            backgroundImage: "url(" + JSON.stringify(current.artwork) + ")",
          }}
        >
          <div className="arena-copy">
            <h1>{current.title}</h1>
            <p>{current.description}</p>
            <Link className="cta" href={current.href}>
              {current.label}
              <ArrowUpRight size={17} />
            </Link>
          </div>
        </article>
      ) : (
        children
      )}
      {banners.length > 0 && (
        <div className="carousel-rail">
          <div className="rail-dots">
            {[firstTitle, ...banners.map((b) => b.title)].map((title, i) => (
              <button
                type="button"
                key={i}
                aria-current={index === i ? "true" : undefined}
                aria-label={"Mostrar " + title}
                onClick={() => move(i)}
              />
            ))}
          </div>
          <span aria-live={playing ? "off" : "polite"}>
            {index + 1} / {count}
          </span>
          {!reduced && (
            <button
              type="button"
              className="rotation-toggle"
              aria-label={paused ? "Reanudar rotación" : "Pausar rotación"}
              onClick={() => setPaused(!paused)}
            >
              {paused ? <Play size={15} /> : <Pause size={15} />}
            </button>
          )}
          <button aria-label="Banner anterior" onClick={() => move(index - 1)}>
            <ChevronLeft size={18} />
          </button>
          <button aria-label="Banner siguiente" onClick={() => move(index + 1)}>
            <ChevronRight size={18} />
          </button>
        </div>
      )}
    </section>
  );
}
