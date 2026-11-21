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
            De los clubes.
            <br />
            <em>Para los clubes.</em>
          </h1>
          <p>
            Mesa de Clubes, una asociación de clubes amateurs y
            semiprofesionales de esports, desarrolla FASE1.
          </p>
        </header>
        <div className="about-body">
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
            <Link className="link" href="/contacto#marcas">
              Habla con organización ↗
            </Link>
          </section>
        </div>
      </Container>
    </Shell>
  );
}
