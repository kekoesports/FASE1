import { expect, it } from "vitest";
import { helpAnswer } from "@/lib/keko";
const questions = [
  "¿Cómo gano puntos en Recompensas?",
  "¿Dónde solicito un canje?",
  "¿Dónde envío feedback?",
  "¿Cómo puedo colaborar con organización?",
].map((question) => ({ question }));
it.each([
  ["quiero más kekocoins", 0],
  ["dónde puedo canjear", 1],
  ["enviar sugerencias", 2],
  ["quiero trabajar", 3],
] as const)("encuentra la guía para %s", (q, i) =>
  expect(helpAnswer(q, questions)).toBe(questions[i]),
);
it.each([
  "no me llega el canje",
  "error de kekocoins",
  "urgente faltan puntos",
  "otro asunto desconocido",
])("deriva la incidencia %s", (q) =>
  expect(helpAnswer(q, questions)).toBeNull(),
);
