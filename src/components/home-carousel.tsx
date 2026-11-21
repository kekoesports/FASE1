import type { ReactNode } from "react";
import { CampaignSlide } from "./campaign-art";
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
      <CampaignSlide key={b.id} banner={b} />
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
