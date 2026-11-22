import Link from "next/link";
import { Shell } from "@/components/shell";
import { Container } from "@/components/ui";
export const metadata = {
  title: "Media kit para retransmitir FASE1",
  description:
    "Descarga los recursos de emisión para clubes y creadores del circuito FASE1.",
};
export default function Kit() {
  return (
    <Shell>
      <Container className="landing-wrap">
        <header className="club-mast feature-copy">
          <small>RETRANSMISIÓN</small>
          <h1>Media kit de FASE1</h1>
          <p>Material de cabina para clubes, casters y canales asociados.</p>
          <a className="cta" download href="/media-kit/fase1-emision.zip">
            Descargar kit completo ↓
          </a>
        </header>
        <div className="channel-grid">
          {[
            [
              "Marcador transparente",
              "marcador.png",
              "Añádelo a OBS como imagen y coloca nombres y puntuación en fuentes de texto.",
            ],
            [
              "Pantalla de espera",
              "espera.png",
              "Activa esta escena durante el check-in o entre mapas.",
            ],
            [
              "Marca FASE1",
              "fase1.svg",
              "Usa el símbolo con margen libre y respeta sus proporciones.",
            ],
          ].map(([name, file, description]) => (
            <article className="feature-copy" key={file}>
              <img
                className="kit-preview"
                src={"/media-kit/" + file}
                alt={name}
              />
              <h2>{name}</h2>
              <p>{description}</p>
              <a href={"/media-kit/" + file} download className="link">
                Descargar ↓
              </a>
            </article>
          ))}
        </div>
        <h2>Antes de salir en directo</h2>
        <p>
          Confirma con organización los derechos del encuentro, el retardo y los
          patrocinadores autorizados para ese juego y edición. Envía tu canal
          para que aparezca en la ficha del torneo.
        </p>
        <Link className="link" href="/creadores">
          Verificar mi canal ↗
        </Link>
      </Container>
    </Shell>
  );
}
