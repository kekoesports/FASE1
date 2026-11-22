"use client";
import { useEffect, useState, type ReactNode } from "react";
import { ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import { HeroKeko } from "./hero-keko";
export function BannerRotation({
  slides,
  titles,
  label,
  variant,
}: {
  slides: ReactNode[];
  titles: string[];
  label: string;
  variant: "home" | "partner";
}) {
  const count = slides.length;
  const [index, setIndex] = useState(0);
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
  const move = (n: number) => setIndex((n + count) % count);

  return (
    <section
      className={variant + "-carousel"}
      onPointerEnter={(e) => setHovered(e.pointerType === "mouse")}
      onPointerLeave={() => setHovered(false)}
      onFocusCapture={(e) => {
        if (!(e.target as Element).closest(".rotation-toggle")) setPaused(true);
      }}
      aria-label={label}
      aria-roledescription="carrusel"
    >
      {variant === "home" ? (
        <HeroKeko key={index} slide={index}>
          {slides[index] ?? slides[0]}
        </HeroKeko>
      ) : (slides[index] ?? slides[0])}
      {count > 1 && (
        <div className="carousel-rail">
          <div className="rail-dots">
            {titles.map((title, i) => (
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
