export const contactTopics = {
  general: {
    label: "Contacto general",
    title: "Habla con organización",
    description:
      "Pregúntanos por el circuito o por la participación de tu comunidad.",
  },
  patrocinio: {
    label: "Patrocinios",
    title: "Tu marca en FASE1",
    description:
      "Cuéntanos qué quieres aportar, a qué juego y en qué momento de la temporada.",
  },
  feedback: {
    label: "Feedback",
    title: "Ayúdanos a mejorar",
    description:
      "Indica en qué página estabas, qué intentabas hacer y qué esperabas encontrar.",
  },
  trabajo: {
    label: "Trabaja con nosotros",
    title: "Trabaja con nosotros",
    description:
      "Cuéntanos en qué área quieres colaborar y tu experiencia en esports. No necesitamos documentos, dirección ni CV en este primer contacto.",
  },
} as const;
export type ContactTopic = keyof typeof contactTopics;
export function isContactTopic(value: unknown): value is ContactTopic {
  return typeof value === "string" && Object.hasOwn(contactTopics, value);
}
