import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { BannerRotation } from "./banner-rotation";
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
  const slides = [
    children,
    ...banners.map((b) => (
      <article
        key={b.id}
        className="arena-hero campaign-slide"
        style={{ backgroundImage: "url(" + JSON.stringify(b.artwork) + ")" }}
      >
        <div className="arena-copy">
          <h1>{b.title}</h1>
          <p>{b.description}</p>
          <Link className="cta" href={b.href}>
            {b.label}
            <ArrowUpRight size={17} />
          </Link>
        </div>
      </article>
    )),
  ];
  return (
    <BannerRotation
      slides={slides}
      titles={[firstTitle, ...banners.map((b) => b.title)]}
      label="Destacados de portada"
      variant="home"
    />
  );
}
