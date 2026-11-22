import {mesaPolicy} from "@/lib/mesa-policy";
import { TextPage } from "@/components/text-page";
export const metadata = { title: "Normativa general" };
export default function Page() {
  return <TextPage title="Normativa general" intro="Cada juego tiene su normativa versionada en su sección. Aquí, lo común a toda la liga."
    sections={[
      ["Plantillas", "La plantilla se congela al cerrar la inscripción. Solo esos jugadores pueden disputar el torneo y solo ellos reciben sus trofeos."],
      ["Resultados", "El capitán informa, el rival confirma o reclama. Si hay reclamación, decide el árbitro y su resolución es la oficial."],
      ["Clasificación", "Se publica en versiones numeradas. El público siempre ve la última versión oficial."],
    ]}><section className="feature-copy"><h2>Normativa de redes y contenido de Mesa de Clubes</h2>
      <p>Se aplica a los canales oficiales, las campañas y quienes representan al club. Distingue convivencia obligatoria, colaboración esperada y recomendaciones editoriales voluntarias. Cada club registra su aceptación desde su ficha.</p>
      <a className="link" href={mesaPolicy.path}>Leer la versión {mesaPolicy.version} (PDF, 6 páginas) ↗</a></section></TextPage>;
}
