import { TextPage } from "@/components/text-page";
export const metadata = { title: "Contacto" };
export default function Page() {
  return <TextPage title="Contacto" sections={[["Organización", "[CORREO DE CONTACTO] · [DISCORD DE LA LIGA]"], ["Incidencias de convivencia", "[CANAL O CORREO DEL RESPONSABLE DE MEDIACIÓN]"]]} />;
}
