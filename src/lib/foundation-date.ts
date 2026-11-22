import { z } from "zod";

export function madridToday() {
  return new Intl.DateTimeFormat("sv-SE", {timeZone:"Europe/Madrid", year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date());
}
export const foundationDate = z.iso.date().refine(day => day >= "0001-01-01" && day <= madridToday());
export function displayFoundation(day: string) {
  return new Intl.DateTimeFormat("es-ES", {dateStyle:"long", timeZone:"UTC"}).format(new Date(day+"T12:00:00Z"));
}
