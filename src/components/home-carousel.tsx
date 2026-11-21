"use client";
import { useState, type ReactNode } from "react";
import { ChevronLeft, ChevronRight, ArrowUpRight } from "lucide-react";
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
  const current = banners[index - 1];
  const move = (n: number) => setIndex((n + count) % count);
  return (
    <section
      className="home-carousel"
      aria-label="Destacados de portada"
      aria-roledescription="carrusel"
    >
      {current ? (
        <article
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
          <span aria-live="polite">
            {index + 1} / {count}
          </span>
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
