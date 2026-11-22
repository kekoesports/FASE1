import Link from "next/link";
import {clubBadgeImage} from "./ui";
import { BrandedCampaign } from "./branded-campaign";
import { isPartnerDesign } from "@/lib/partner-designs";
import type { CSSProperties } from "react";
import { ArrowUpRight, Clapperboard, Server, Landmark } from "lucide-react";

type Banner = {
  title: string;
  description: string;
  label: string;
  href: string;
  artwork: string;
};
export function CampaignSlide({
  banner: b,
  preview = false,
}: {
  banner: Banner;
  preview?: boolean;
}) {
  const clubMark = b.href.startsWith("/clubes/") ? clubBadgeImage(b.href.slice(8)) : null;
  const action = (
    <>
      {b.label}
      <ArrowUpRight size={17} />
    </>
  );
  return (
    <article
      className="arena-hero campaign-slide"
      style={{ "--banner-art": "url(" + JSON.stringify(b.artwork) + ")", backgroundImage: "var(--banner-art)" } as CSSProperties}
    >
      <div className="arena-copy">
        {clubMark && <img className="club-ad-mark" src={clubMark} width={46} height={46} alt="" />}
        <h1>{b.title}</h1>
        <p>{b.description}</p>
        {preview ? (
          <span className="cta">{action}</span>
        ) : (
          <Link className="cta" href={b.href}>
            {action}
          </Link>
        )}
      </div>
    </article>
  );
}

type Campaign = {
  name: string;
  headline: string | null;
  description: string | null;
  creative: string;
  url: string;
};
export function PartnerAd({
  campaign: s,
  preview = false,
}: {
  campaign: Campaign;
  preview?: boolean;
}) {
  if(isPartnerDesign(s.creative))return <BrandedCampaign design={s.creative} headline={s.headline} description={s.description} url={s.url} preview={preview}/>;
  const content = (
    <>
      <div className="ad-signature">
        {s.name.toUpperCase() === "SOCIALPRO" ? (
          <img alt="SOCIALPRO" src="/patrocinio/socialpro.webp" />
        ) : (
          <strong>{s.name}</strong>
        )}
        <ArrowUpRight size={19} />
      </div>
      {s.creative === "video" && (
        <div className="ad-art film-art" aria-hidden="true">
          <Clapperboard />
          <i />
          <i />
          <i />
        </div>
      )}
      {s.creative === "city" && (
        <div className="ad-art city-art" aria-hidden="true">
          <Landmark />
        </div>
      )}
      {s.creative === "servers" && (
        <div className="ad-art rack-art" aria-hidden="true">
          <Server />
          <Server />
        </div>
      )}
      <div className="ad-text">
        <h3>{s.headline}</h3>
        {s.description && <p>{s.description}</p>}
      </div>
    </>
  );
  const className = "partner-ad ad-" + s.creative;
  return preview ? (
    <div className={className}>{content}</div>
  ) : (
    <a className={className} href={s.url} rel="sponsored noopener">
      {content}
    </a>
  );
}
