import {creatorDirectory,memberChannels} from "@/lib/creator-directory";
import type { MetadataRoute } from "next";
import { eq, and, ne, or, lte, isNull } from "drizzle-orm";
import { getDb } from "@/db";
import { games, clubs, tournaments, news } from "@/db/schema";
import { publicOrigin } from "@/lib/seo";
export const dynamic = "force-dynamic";
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const origin = publicOrigin();
  if (!origin) return [];
  const db = getDb(),
    [gs, ts, cs, ns, members] = await Promise.all([
      db.select().from(games).where(eq(games.visible, true)),
      db
        .select({ g: games.slug, t: tournaments.slug })
        .from(tournaments)
        .innerJoin(games, eq(games.id, tournaments.gameId))
        .where(and(eq(games.visible, true), ne(tournaments.status, "draft"))),
      db
        .select({ slug: clubs.slug })
        .from(clubs)
        .where(eq(clubs.admission, "approved")),
      db
        .select({ slug: news.slug })
        .from(news)
        .leftJoin(games, eq(games.id, news.gameId))
        .where(
          and(
            or(isNull(news.gameId), eq(games.visible, true)),
            or(
              eq(news.status, "published"),
              and(
                eq(news.status, "scheduled"),
                lte(news.publishAt, new Date()),
              ),
            ),
          ),
        ),
      memberChannels(),
    ]);
  return [
    "/",
    "/sobre-nosotros","/partners","/recompensas","/privacidad","/cookies","/aviso-legal","/normativa-general","/convivencia","/contacto",
    ...creatorDirectory.map(c=>"/creadores/"+c.slug),
    ...new Set(members.map(c=>"/creadores/miembro-"+c.id)),
    "/media-kit",
    "/clubes",
    "/creadores",
    "/noticias",
    ...gs.flatMap((g) =>
      [
        "/torneos","/general",
        "/estadisticas",
        "/clasificacion",
        "/calendario",
        "/normativa",
        "/actualizaciones",
      ].map((path) => "/" + g.slug + path),
    ),
    ...ts.map((x) => "/" + x.g + "/torneos/" + x.t),
    ...cs.map((x) => "/clubes/" + x.slug),
    ...ns.map((x) => "/noticias/" + x.slug),
  ].map((path) => ({ url: origin + path }));
}
