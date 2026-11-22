import { BannerRotation } from "./banner-rotation";
import { PartnerAd } from "./campaign-art";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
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
            <PartnerAd key={s.id} campaign={s} />
          ))}
        />
      )}
      <aside className="brand-invite">
        <div>
          <p className="overline">Patrocina FASE1</p>
          <h3>¿Quieres que tu marca salga aquí?</h3>
        </div>
        <Link className="cta" href="/contacto?tipo=patrocinio#marcas">
          Contacta con nosotros <ArrowUpRight size={18} />
        </Link>
      </aside>
    </section>
  );
}
