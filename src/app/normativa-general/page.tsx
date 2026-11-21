import { TextPage } from "@/components/text-page";
export const metadata = { title: "Normativa general" };
export default function Page() {
  return <TextPage title="Normativa general" intro="Cada juego tiene su normativa versionada en su sección. Aquí, lo común a toda la liga."
    sections={[
      ["Plantillas", "La plantilla se congela al cerrar la inscripción. Solo esos jugadores pueden disputar el torneo y solo ellos reciben sus trofeos."],
      ["Resultados", "El capitán informa, el rival confirma o reclama. Si hay reclamación, decide el árbitro y su resolución es la oficial."],
      ["Clasificación", "Se publica en versiones numeradas. El público siempre ve la última versión oficial."],
    ]} />;
}
