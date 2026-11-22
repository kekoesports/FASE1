import Link from "next/link";
import { Shell } from "@/components/shell";
import { Container } from "@/components/ui";
export const metadata = { title: "Sobre nosotros · Mesa de Clubes" };
export default function About() {
  return (
    <Shell>
      <Container className="landing-wrap">
        <header className="about-hero">
          <p className="overline">Sobre nosotros</p>
          <h1>
            Qué es <em>FASE1.</em>
          </h1>
          <p>
            Mesa de Clubes, una asociación de clubes amateurs y
            semiprofesionales de esports, desarrolla FASE1.
          </p>
        </header>
        <div className="channel-grid">{[["Clubes","Presenta el club y su responsable. Tras la admisión, invita a tus jugadores, elige titulares y suplentes según las bases de la edición e inscríbete en un torneo.","/alta","Presentar mi club"],["Jugadores","Busca tu club y envía una solicitud desde su ficha. Cuando recibas la invitación de tu capitán podrás activar tu cuenta.","/clubes","Explorar clubes"],["Creadores","Verifica tu canal con organización y crea un torneo para tu comunidad. El media kit te ayuda a preparar la emisión.","/creadores","Presentar mi canal"]].map(([title,body,url,cta])=><section className="feature-copy" key={url}><h2>{title}</h2><p>{body}</p><Link className="link" href={url}>{cta} ↗</Link></section>)}</div><div className="about-body">
          <section>
            <h2>Un circuito compartido</h2>
            <p>
              Un club necesita rivales, fechas y reglas claras para competir. En
              FASE1 las plantillas encuentran torneos de VALORANT, League of
              Legends y Counter-Strike 2 y pueden seguir sus resultados desde la
              inscripción hasta la final.
            </p>
            <Link className="link" href="/clubes">
              Conoce los clubes ↗
            </Link>
          </section>
          <section>
            <h2>Una comunidad que organiza</h2>
            <p>
              Los clubes solicitan su admisión y los creadores verifican su
              canal para organizar torneos. Las marcas también pueden participar
              con herramientas, servicios y apoyo a las competiciones.
            </p>
            <Link className="link" href="/contacto?tipo=patrocinio#marcas">
              Habla con organización ↗
            </Link>
          </section>
        </div>
      </Container>
    </Shell>
  );
}
