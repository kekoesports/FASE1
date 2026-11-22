import { and, asc, eq, desc } from "drizzle-orm";
import { getDb } from "@/db";
import { clubs, games, vacancies } from "@/db/schema";
export const newsSections = {
  competicion: "Competición",
  clubes: "Actualidad de clubes",
  convocatorias: "Convocatorias",
};
export const vacancyKinds = {
  jugador: "Jugador",
  creador: "Creador de contenido",
};
export const partnerClasses = {
  principal: "Patrocinadores principales",
  tecnologia: "Partners tecnológicos",
  institucional: "Partners institucionales",
  general: "Partners colaboradores",
};
export async function openings(filters: { club?: number; game?: string } = {}) {
  return getDb()
    .select({ v: vacancies, c: clubs, g: games })
    .from(vacancies)
    .innerJoin(clubs, eq(clubs.id, vacancies.clubId))
    .innerJoin(games, eq(games.id, vacancies.gameId))
    .where(
      and(
        eq(clubs.admission, "approved"),
        eq(games.visible, true),
        eq(vacancies.active, true),
        filters.club ? eq(clubs.id, filters.club) : undefined,
        filters.game ? eq(games.slug, filters.game) : undefined,
      ),
    )
    .orderBy(desc(vacancies.created), asc(vacancies.id));
}
