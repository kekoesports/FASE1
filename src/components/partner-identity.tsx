import {
  AudioLines,
  Clapperboard,
  Landmark,
  Layers3,
  Orbit,
  RadioTower,
  ScanLine,
  Shirt,
  University,
} from "lucide-react";
import { isPartnerDesign } from "@/lib/partner-designs";
import { PartnerLogo } from "./branded-campaign";
const identities = [
  {
    name: "SOCIALPRO",
    mark: Orbit,
    style: "social",
    copy: "Conecta marcas de gaming con creadores y gestiona acuerdos de contenido para el circuito.",
  },
  {
    name: "ClipHub",
    mark: Clapperboard,
    style: "clip",
    copy: "Los creadores convierten los momentos decisivos de una emisión en clips para sus canales.",
  },
  {
    name: "Ayuntamiento de Melilla",
    mark: Landmark,
    style: "city",
    copy: "El circuito se acerca a los clubes y a la comunidad local a través de jornadas de esports.",
  },
  {
    name: "Lumen Relay",
    mark: RadioTower,
    style: "relay",
    copy: "Apoyo a la realización y a la señal de los encuentros destacados.",
  },
  {
    name: "Faro Studio",
    mark: ScanLine,
    style: "faro",
    copy: "Piezas gráficas y contenido social para contar la temporada desde cada club.",
  },
  { name: "Nexo Grid", mark: Layers3, style: "grid", copy: "" },
  { name: "Campus Umbral", mark: University, style: "campus", copy: "" },
  { name: "Punto Respawn", mark: Shirt, style: "kit", copy: "" },
];
export function PartnerIdentity({
  name,
  description,
  demo,
  creative,
}: {
  name: string;
  description: string | null;
  demo: boolean;
  creative?: string;
}) {
  const brand = identities.find(
      (b) => b.name.toLowerCase() === name.trim().toLowerCase(),
    ),
    Mark = brand?.mark ?? AudioLines;
  const copy = description || (demo ? brand?.copy : "");
  return (
    <>
      <div
        className={"brand-poster poster-" + (creative && isPartnerDesign(creative) ? creative : brand?.style ?? "studio")}
        aria-hidden="true"
      >
        {name.trim().toLowerCase()==="mesa de clubes" ? <img src="/patrocinio/mesa-de-clubes.png" alt=""/> : creative && isPartnerDesign(creative) ? <PartnerLogo design={creative}/> : brand?.style === "social" ? (
          <img src="/patrocinio/socialpro.webp" alt="" />
        ) : (
          <>
            <Mark strokeWidth={1.65} />
            <b>{name}</b>
          </>
        )}
      </div>
      <div className="brand-description">
        <h3>{name}</h3>
        {copy && <p>{copy}</p>}
      </div>
    </>
  );
}
