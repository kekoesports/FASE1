import { BannerRotation } from "./banner-rotation";
import Link from "next/link";
import { ArrowUpRight, Clapperboard, Server, Landmark } from "lucide-react";
import { activeSponsors } from "@/lib/queries";
import { isCreatorDemo } from "@/lib/creator-demo";
export async function PartnerCampaigns() {
  const campaigns = (await activeSponsors("home")).filter((s) => s.headline);
  return (
    <section className="partner-campaigns" id="marcas">
      <div className="section-line">
        <div>
          <p className="overline">
            {isCreatorDemo() ? "Publicidad de ejemplo" : "Publicidad"}
          </p>
          <h2>
            Marcas del circuito<i>.</i>
          </h2>
        </div>
      </div>
      {campaigns.length > 0 && (
        <BannerRotation
          label="Publicidad de partners"
          variant="partner"
          titles={campaigns.map((s) => s.name)}
          slides={campaigns.map((s) => (
            <a
              key={s.id}
              className={"partner-ad ad-" + s.creative}
              href={s.url}
              rel="sponsored noopener"
            >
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
            </a>
          ))}
        />
      )}
      <aside className="brand-invite">
        <div>
          <p className="overline">Patrocina FASE1</p>
          <h3>¿Quieres que tu marca salga aquí?</h3>
        </div>
        <Link className="cta" href="/contacto#marcas">
          Contacta con nosotros <ArrowUpRight size={18} />
        </Link>
      </aside>
    </section>
  );
}
