"use client";
import { useEffect, useRef, useState } from "react";
import { validSeriesScore } from "@/lib/series-score";
import { Monitor, Smartphone, Eye } from "lucide-react";
import { CampaignSlide, PartnerAd } from "./campaign-art";
import { ArticleBody } from "./article-body";

type PreviewProps = {
  kind: "banner" | "sponsor" | "news" | "event" | "score";
  featuredGame?: string;
  teams?: [string, string];
  name?: string;
  expired?: boolean;
  game?: string;
  bestOf?: number;
  zone?: string;
};
type Fields = Record<string, string>;
const titles = {
  banner: "Banner de portada",
  sponsor: "Campaña de patrocinio",
  news: "Noticia",
  event: "Ficha del torneo",
  score: "Marcador propuesto",
};

function EventPreview({
  fields: f,
  props,
}: {
  fields: Fields;
  props: PreviewProps;
}) {
  const zone = f.zone || props.zone || "UTC";
  function date(value: string) {
    if (!value) return "Por definir";
    try {
      return new Intl.DateTimeFormat("es-ES", {
        timeZone: zone,
        dateStyle: "short",
        timeStyle: "short",
      }).format(new Date(value + "Z"));
    } catch {
      return "Revisa la fecha y la zona horaria";
    }
  }
  return (
    <article className="crm-editorial">
      {props.featuredGame && <div className="builder-cover" style={{backgroundImage:["valorant","league-of-legends","counter-strike-2","rocket-league"].includes(props.featuredGame) ? "linear-gradient(0deg,#10171cea,transparent), url(/games/banners/"+props.featuredGame+".webp)" : undefined}}><span>Inscripción abierta</span></div>}
      <small>
        {f["gameId:label"] || props.game} · BO{f.bestOf || props.bestOf}
      </small>
      <h3>{f.name || props.name || "Nombre del torneo"}</h3>
      <p>
        {f.slots} plazas · {zone}{" "}
        {f.seasonId
          ? " · " + f["seasonId:label"]
          : f.seasonName
            ? " · " + f.seasonName
            : ""}
      </p>
      <dl>
        {[
          ["close", "Fin de inscripción"],
          ["checkin", "Fin de check-in"],
          ["start", "Primer partido"],
        ].map(([key, label]) => (
          <div key={key}>
            <dt>{label}</dt>
            <dd>{date(f[key])}</dd>
          </div>
        ))}
      </dl>
      {f.format && <p>{f["format:label"]} · {f.slots==="40"?"8 directos a octavos · 16 en repesca · 103 partidos · 9 semanas":"4 directos a cuartos · 8 en repesca · 43 partidos · 8 semanas"}</p>}
      {(["gold","silver","bronze"] as const).map((key,i)=>f[key] && <p key={key}><strong>{i+1}.º puesto</strong> · {f[key]}</p>)}
      {f.rules && <p className="crm-copy">{f.rules}</p>}
    </article>
  );
}

function Content({ props, f }: { props: PreviewProps; f: Fields }) {
  if (props.kind === "score" && props.teams && props.bestOf) {
    const a = Number(f.scoreA),
      b = Number(f.scoreB);
    const complete = !!f.scoreA && !!f.scoreB;
    const valid = complete && validSeriesScore(props.bestOf, a, b);
    return (
      <article className="crm-editorial">
        <small>Propuesta arbitral · BO{props.bestOf}</small>
        <h3>
          {props.teams[0]} {f.scoreA || "–"} : {f.scoreB || "–"}{" "}
          {props.teams[1]}
        </h3>
        <p>
          {valid
            ? "Ganador de la serie · " + props.teams[a > b ? 0 : 1]
            : complete
              ? "Revisa el marcador para una serie al mejor de " +
                props.bestOf +
                "."
              : "Introduce el marcador de ambos equipos."}
        </p>
        {(f.reason || f.resolution) && (
          <p className="crm-copy">{f.reason || f.resolution}</p>
        )}
      </article>
    );
  }
  if (props.kind === "event") return <EventPreview props={props} fields={f} />;
  if (props.kind === "news")
    return (
      <article className="crm-editorial">
        <small>
          {f["gameId:label"]} · {f["status:label"]}
          {f.featured && " · Destacada"} {f.publishAt?.replace("T", " ")}
        </small>
        <h3>{f.title || "Título de la noticia"}</h3>
        <strong>{f.excerpt}</strong>
        {f.coverAlt && <small>Descripción de portada · {f.coverAlt}</small>}
        {f.tournamentId && <small>Torneo relacionado · {f["tournamentId:label"]}</small>}
        <ArticleBody body={f.body || ""} />
      </article>
    );
  if (props.kind === "banner") {
    const image = f.artwork || "";
    const validImage =
      ["/arena.webp", "/equipo-arena.webp"].includes(image) ||
      /^https:\/\//i.test(image);
    return (
      <>
        <p className="crm-meta">
          {f.active ? "Visible en portada" : "Oculto en portada"} · Orden{" "}
          {f.sort} · {f.href}
        </p>
        <CampaignSlide
          preview
          banner={{
            title: f.title || "Título del banner",
            description: f.description,
            href: "/",
            label: f.label || "Botón",
            artwork: validImage ? image : "",
          }}
        />
        {!validImage && (
          <p>Selecciona un fondo o introduce una imagen HTTPS.</p>
        )}
      </>
    );
  }
  const name = f.name || props.name || "Nombre de la marca";
  const restricted =
    f.category === "regulated" &&
    (f.placement?.split("/")[0] !== "counter-strike-2" || !f.reviewed);
  const hidden = props.expired
    ? "Campaña caducada"
    : f.active === ""
      ? "Campaña desactivada"
      : restricted
        ? "Requiere ubicación CS2 y revisión"
        : "";
  const banner = f.placement === "home" && !!f.headline?.trim();
  return (
    <>
      <p className="crm-meta">
        {f["placement:label"]} ·{" "}
        {hidden ||
          (banner
            ? "Franja y banner rotativo"
            : "Franja de patrocinadores")}{" "}
        · Orden {f.sort} {f["tier:label"] && " · " + f["tier:label"]}{" "}
        {f.url && " · " + f.url}
      </p>
      {!hidden &&
        (banner ? (
          <PartnerAd
            preview
            campaign={{
              name,
              headline: f.headline,
              description: f.description,
              creative: f.creative,
              url: "",
            }}
          />
        ) : (
          <div className="crm-strip">
            <span>Patrocinadores</span>
            <strong>{name}</strong>
          </div>
        ))}
    </>
  );
}

export function AdminPreview(props: PreviewProps) {
  const ref = useRef<HTMLDetailsElement>(null);
  const [fields, setFields] = useState<Fields | null>(null);
  const [mobile, setMobile] = useState(false);
  const [expanded, setExpanded] = useState(!!props.featuredGame);
  useEffect(() => {
    if (!expanded) return;
    const form = ref.current?.closest("form");
    if (!form) return;
    function read() {
      if (!form) return;
      const values: Fields = {};
      for (const el of Array.from(form.elements)) {
        if (
          !(
            el instanceof HTMLInputElement ||
            el instanceof HTMLSelectElement ||
            el instanceof HTMLTextAreaElement
          ) ||
          !el.name
        )
          continue;
        values[el.name] =
          el instanceof HTMLInputElement && el.type === "checkbox"
            ? el.checked
              ? "on"
              : ""
            : el.value;
        if (el instanceof HTMLSelectElement)
          values[el.name + ":label"] = el.selectedOptions[0]?.text || "";
      }
      setFields(values);
    }
    read();
    const afterChange = () => queueMicrotask(read);
    form.addEventListener("input", afterChange);
    form.addEventListener("change", afterChange);
    const reset = () => queueMicrotask(read);
    form.addEventListener("reset", reset);
    return () => {
      form.removeEventListener("input", afterChange);
      form.removeEventListener("change", afterChange);
      form.removeEventListener("reset", reset);
    };
  }, [expanded]);
  return (
    <details
      ref={ref}
      open={expanded}
      className="crm-preview full"
      onToggle={(e) => setExpanded(e.currentTarget.open)}
    >
      <summary>
        <Eye size={17} /> Vista previa · {titles[props.kind]}
      </summary>
      <div className="crm-toolbar">
        <span>Edición sin guardar</span>
        <div role="group" aria-label="Ancho de la vista previa">
          <button
            type="button"
            aria-pressed={!mobile}
            onClick={() => setMobile(false)}
          >
            <Monitor size={15} />
            Escritorio
          </button>
          <button
            type="button"
            aria-pressed={mobile}
            onClick={() => setMobile(true)}
          >
            <Smartphone size={15} />
            Móvil
          </button>
        </div>
      </div>
      <div className="crm-device" data-mobile={mobile}>
        {expanded && fields && <Content props={props} f={fields} />}
      </div>
    </details>
  );
}
