import { TextPage } from "@/components/text-page";
export const metadata = { title: "Código de convivencia" };
export default function Page() {
  return <TextPage title="Código de convivencia" intro="Los clubes compiten entre sí, pero comparten una responsabilidad: que las rivalidades generen afición y no conflictos personales. Resumen; el texto completo lo aprueba la asociación."
    sections={[
      ["Igualdad entre clubes", "El tamaño, la antigüedad o la audiencia de un club no le dan privilegios de trato."],
      ["Rivalidad sana", "El trashtalk vale cuando ataca la expectativa competitiva, el resultado o el historial entre clubes. Nunca la identidad, la intimidad ni la valía de las personas. Tras un enfrentamiento, un GG nunca sobra."],
      ["Límites", "No se aceptan ataques personales, discriminación, contenido sexual o violento, acoso, difusión de datos privados, acusaciones sin pruebas, suplantaciones ni represalias contra quien informa de buena fe."],
      ["Identidad de los clubes", "Menciona correctamente a los rivales y usa sus logotipos buenos. Cada ficha de club tiene su kit de marca."],
      ["Incidencias", "Cualquier miembro puede enviar una incidencia con enlace, fecha, contexto y evidencias. Se escucha al club afectado y se resuelve de forma proporcionada: leve, grave o muy grave."],
    ]} />;
}
