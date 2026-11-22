import {operatorFields} from "@/lib/operator";
import Link from "next/link";
import { Shell } from "./shell";
import { Container } from "./ui";
const env = process.env;
const titles = {
  privacidad: "Política de privacidad",
  cookies: "Cookies y almacenamiento",
  "aviso-legal": "Aviso legal",
};
function Operator() {
  return (
    <section>
      <h2>Titular y contacto</h2>
      <p>
        FASE1 es un proyecto de Mesa de Clubes, asociación de clubes amateurs y
        semiprofesionales.
      </p>
      <dl>
        {[...operatorFields(),{label:"Inscripción registral",value:env.FASE1_LEGAL_REGISTRY}].map(({label,value}) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>
              {value || "Pendiente de completar antes de la apertura pública"}
            </dd>
          </div>
        ))}
      </dl>
      <p>
        {env.FASE1_PRIVACY_EMAIL ? (
          <a href={"mailto:" + env.FASE1_PRIVACY_EMAIL}>
            {env.FASE1_PRIVACY_EMAIL}
          </a>
        ) : (
          "Buzón de privacidad pendiente de publicar. Durante las pruebas utiliza datos de ejemplo."
        )}
      </p>
      <p><Link className="link" href="/contacto?tipo=derechos">Solicitar mis datos, su rectificación o la supresión de mi cuenta</Link></p>
    </section>
  );
}
export function LegalPage({ kind }: { kind: keyof typeof titles }) {
  return (
    <Shell>
      <Container className="landing-wrap legal-copy">
        <header>
          <p className="overline">Organización / FASE1</p>
          <h1>{titles[kind]}</h1>
        </header>
        {kind !== "cookies" && <Operator />}
        {kind === "privacidad" && (
          <>
            <section>
              <h2>Qué datos se utilizan y para qué</h2>
              <p>
                Para gestionar la admisión, la cuenta y la participación se
                tratan el correo, el alias, el club, la convocatoria y las
                actas. Las capitanías invitan a sus jugadores. Organización y
                árbitros acceden a salas, capturas y tickets para resolver
                incidencias. Los rivales pueden leer el chat compartido del
                partido.
              </p>
              <p>
                Las candidaturas a clubes incluyen el alias, el correo y el
                mensaje. Los recibe la capitanía del club elegido y pueden
                enviarse a su correo registrado. Las propuestas de marca y de
                creadores llegan a organización. La gestión de estas solicitudes
                y del servicio solicitado es su finalidad.
              </p>
              <p>
                Los emparejamientos, resultados, logros y clasificaciones
                emplean datos competitivos. Los puntos de actividad y canjes se
                asocian a la ficha o al club. Los saldos reflejan partidos, torneos, canjes y, cuando corresponde, bonificaciones anteriores. La entrega puede requerir talla o
                dirección cuando se solicita un artículo físico.
              </p>
            </section>
            <section>
              <h2>Visibilidad, menores y servicios externos</h2>
              <p>
                Los nombres de club, alias competitivos y resultados pueden
                aparecer en el circuito. Los retratos de jugadores requieren
                autorización. Se restringe la información de menores en las
                fichas individuales. Evita incluir nombres reales, contraseñas o
                datos de terceros en chats y capturas.
              </p>
              <p>
                Para las nuevas inscripciones de titulares y suplentes se comprueba una cuenta de X y la del juego (Steam para CS2, Riot para LoL y VALORANT). Organización verifica X mediante un código en la biografía. El perfil adulto muestra los kekos disponibles y los identificadores que su titular haya autorizado a publicar. Las estadísticas importadas y el historial de canjes son privados. Desde Conexiones
                puedes desvincular la cuenta y borrar sus estadísticas
                personales vinculadas. Los miembros adultos con canal aprobado y
                afiliación vigente aparecen en el directorio con su alias, club
                y canal. Las fichas editoriales de creadores identifican la
                fuente pública del club y el canal. Puedes solicitar su
                corrección o retirada.
              </p>
            </section>
            <section>
              <h2>Bases, conservación y derechos</h2><p>Al firmar en nombre del club se registra el nombre del representante, su cuenta, la fecha, la declaración y la versión del documento. La ficha pública muestra el estado de aceptación. El justificante con el nombre queda disponible para la capitanía autorizada y organización.</p><p>Los formularios de contacto, feedback y colaboración envían a organización el alias o nombre, correo y mensaje. Utilizamos estos datos para tramitar tu petición. La presentación profesional sirve para un primer contacto. Evita enviar CV, documentos o datos sensibles. El equipo responsable puede marcar la consulta como atendida.</p>
              <p>
                La gestión de inscripciones, invitaciones, soporte y entregas se
                vincula a la prestación solicitada. Las imágenes opcionales y
                las conexiones requieren autorización. Para seguridad, arbitraje
                y prevención de duplicidades se debe documentar la necesidad y
                ponderar el interés legítimo. Las obligaciones legales se
                atienden cuando proceda.
              </p>
              <p>
                Conservamos la información necesaria mientras se gestione la
                cuenta, el torneo, la incidencia o el canje. Antes del
                lanzamiento faltan por fijar los plazos por categoría, la
                supresión y el bloqueo para reclamaciones, los proveedores
                efectivos, sus países y las garantías para transferencias
                internacionales.
              </p>
              <p>
                Puedes solicitar acceso, rectificación, supresión, oposición,
                limitación y portabilidad cuando corresponda, y retirar una
                autorización. Utiliza el contacto del titular. Puedes reclamar
                ante la{" "}
                <a href="https://www.aepd.es/">
                  Agencia Española de Protección de Datos
                </a>
                .
              </p>
            </section>
          </>
        )}
        {kind === "cookies" && (
          <>
            <section>
              <h2>Qué guarda este sitio</h2>
              <dl>
                {[
                  [
                    "sid · 14 días",
                    "Sesión de usuario. La demo utiliza fase1_copa_demo. Al cerrar sesión se elimina.",
                  ],
                  [
                    "fase1_link_steam y fase1_link_riot · 10 minutos",
                    "Durante la vinculación se comprueba el retorno del proveedor. Se elimina al terminar o al caducar.",
                  ],
                  [
                    "keko_rating · 90 días",
                    "Al valorar una respuesta se recuerda el voto para evitar duplicados. La demo utiliza keko_demo.",
                  ],
                  [
                    "fase1-keko-greeting · sesión de pestaña",
                    "KEKO recuerda en sessionStorage si ya has abierto o recibido la ayuda. El contador de inactividad se ejecuta en tu navegador.",
                  ],
                ].map(([n, d]) => (
                  <div key={n}>
                    <dt>{n}</dt>
                    <dd>{d}</dd>
                  </div>
                ))}
              </dl>
            </section>
            <section>
              <h2>Cómo gestionarlo</h2>
              <p>
                Puedes borrar los datos de FASE1 en los ajustes de tu navegador.
                Si eliminas la cookie de sesión tendrás que volver a entrar. Las
                notificaciones de escritorio requieren un permiso independiente
                que puedes revocar desde los permisos del sitio.
              </p>
              <p>
                Esta versión sirve las fuentes localmente y enlaza a los canales
                externos. No incorpora un rastreador de publicidad o analítica.
                Si se incorporan tecnologías opcionales habrá que ofrecer su
                configuración antes de activarlas.
              </p>
            </section>
          </>
        )}
        {kind === "aviso-legal" && (
          <section>
            <h2>Uso del circuito</h2>
            <p>
              La normativa publicada en cada torneo establece los requisitos, el
              formato, el arbitraje y los premios. En la demo, los
              saldos, patrocinios y entregas son ejemplos.
            </p>
            <p>
              La identidad de cada club, juego y marca corresponde a sus
              respectivos titulares. Los canales y tiendas enlazados tienen sus
              propias condiciones. Para una incidencia competitiva utiliza la
              sala del encuentro o el agente KEKO.
            </p>
            <Link href="/normativa-general">
              Consultar la normativa del circuito ↗
            </Link>
          </section>
        )}
        <nav>
          {Object.entries(titles)
            .filter(([slug]) => slug !== kind)
            .map(([slug, name]) => (
              <Link key={slug} className="link" href={"/" + slug}>
                {name} ↗{" "}
              </Link>
            ))}
        </nav>
      </Container>
    </Shell>
  );
}
