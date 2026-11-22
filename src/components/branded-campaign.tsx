import { ArrowUpRight } from "lucide-react";
import { partnerDesigns, type PartnerDesign } from "@/lib/partner-designs";

export function PartnerLogo({design}:{design:PartnerDesign}) {
  const brand=partnerDesigns[design];
  return <span className={"partner-logo logo-"+design}>
    {design==="socialpro" && <img src="/patrocinio/socialpro-simbolo.webp" alt=""/>}
    <img src={"/patrocinio/"+brand.logo} alt={brand.name}/>
  </span>;
}

export function BrandedCampaign({design,headline,description,url,preview}:{
  design:PartnerDesign;headline:string|null;description:string|null;url:string;preview:boolean;
}) {
  const brand=partnerDesigns[design];
  const content=<>
    <div className="campaign-message">
      <PartnerLogo design={design}/>
      <h3>{headline}</h3>
      {description && <p>{description}</p>}
      <span className="campaign-action">{brand.action} <ArrowUpRight size={17}/></span>
    </div>
    <div className="campaign-visual" aria-hidden="true">
      {design==="socialpro"?<img src="/patrocinio/socialpro-simbolo.webp" alt=""/>:
        <img src={design==="melilla"?"/patrocinio/melilla-vieja.webp":"/patrocinio/nima-trofeos.webp"} alt=""/>}
    </div>
  </>;
  const className="branded-campaign campaign-"+design;
  return preview?<div className={className}>{content}</div>:<a className={className} href={url} rel="sponsored noopener noreferrer">{content}</a>;
}
