import { TextPage } from "@/components/text-page";
export const metadata = { title: "Contacto" };
export default function Page() {
  return <TextPage title="Contacto" sections={[["Consultas sobre un torneo", "Consulta sus fechas, plazas y reglamento en la ficha de la competición."], ["Revisión de resultados", "El capitán puede reclamar el marcador desde Mi cuenta. El árbitro recibe la reclamación en el panel de organización."]]} />;
}
