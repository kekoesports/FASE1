import { and, eq, isNull } from "drizzle-orm";
import { getDb } from "@/db";
import {
  players,
  creatorProfiles,
  clubMembers,
  clubs,
  games,
} from "@/db/schema";
import { isCreatorDemo } from "./creator-demo";
// Editorial. Publicar solo afiliaciones y canales atribuidos por el propio club.
export const creatorDirectory = [
  {
    slug: "jamescrasher",
    name: "JamesCrasher",
    channel: "https://www.twitch.tv/jamescrasher",
  },
  { slug: "xgonnn", name: "XGonnn_", channel: "https://www.twitch.tv/xgonnn_" },
  {
    slug: "lanaicita",
    name: "LaNaicita",
    channel: "https://www.twitch.tv/lanaicita",
  },
].map((p) => ({
  ...p,
  club: "melilla-titans",
  clubName: "Melilla Titans",
  source: "https://melillatitans.com/",
  event:
    "https://melillatitans.com/noticias/melilla-titans-cierra-con-exito-su-mt-spooky-season",
  reviewed: "22 de noviembre de 2026",
}));

export async function memberChannels(clubSlug?: string, playerId?: number) {
  const rows = await getDb()
    .selectDistinct({
      id: players.id,
      name: players.nick,
      club: clubs.slug,
      clubName: clubs.name,
      channel: creatorProfiles.channel,
    })
    .from(creatorProfiles)
    .innerJoin(players, eq(players.userId, creatorProfiles.userId))
    .innerJoin(clubMembers, eq(clubMembers.playerId, players.id))
    .innerJoin(clubs, eq(clubs.id, clubMembers.clubId))
    .innerJoin(games, eq(games.id, clubMembers.gameId))
    .where(
      and(
        eq(creatorProfiles.status, "approved"),
        eq(clubs.admission, "approved"),
        eq(games.visible, true),
        eq(players.isMinor, false),
        isNull(clubMembers.leftAt),
        clubSlug ? eq(clubs.slug, clubSlug) : undefined,
        playerId ? eq(players.id, playerId) : undefined,
      ),
    )
    .orderBy(players.nick, clubs.name);
  return rows.flatMap((r) => {
    if (
      isCreatorDemo() &&
      /^https:\/\/(pulso|bruma)\.example\.test\/?$/.test(r.channel)
    )
      return [
        {
          ...r,
          channel:
            "/demo/canal" +
            (r.channel.includes("bruma") ? "?perfil=bruma" : ""),
        },
      ];
    try {
      const url = new URL(r.channel);
      if (url.protocol === "https:" && !url.hostname.endsWith(".test"))
        return [r];
    } catch {}
    return [];
  });
}
