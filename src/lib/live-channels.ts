import { and, eq } from "drizzle-orm";
import type { DB } from "@/db";
import { broadcasts, games } from "@/db/schema";
const categories: Record<string, string[]> = {
  "counter-strike-2": ["counter-strike", "counter-strike 2"],
  valorant: ["valorant"],
  "league-of-legends": ["league of legends"],
};
let token: { value: string; until: number } | undefined;
export async function syncChannels(db: DB) {
  const client = process.env.TWITCH_CLIENT_ID,
    secret = process.env.TWITCH_CLIENT_SECRET;
  if (!client || !secret) return 0;
  const channels = await db
    .select({ id: broadcasts.id, url: broadcasts.channel, game: games.slug })
    .from(broadcasts)
    .innerJoin(games, eq(games.id, broadcasts.gameId))
    .where(and(eq(broadcasts.automatic, true), eq(games.visible, true)));
  if (!channels.length) return 0;
  if (!token || token.until < Date.now()) {
    const response = await fetch("https://id.twitch.tv/oauth2/token", {
      method: "POST",
      body: new URLSearchParams({
        client_id: client,
        client_secret: secret,
        grant_type: "client_credentials",
      }),
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) throw Error("Twitch OAuth · " + response.status);
    const auth = await response.json();
    token = {
      value: auth.access_token,
      until: Date.now() + Math.max(0, auth.expires_in - 60) * 1000,
    };
  }
  const handle = (url: string) => new URL(url).pathname.slice(1).toLowerCase();
  let count = 0;
  for (let i = 0; i < channels.length; i += 100) {
    const batch = channels.slice(i, i + 100),
      params = new URLSearchParams({ first: "100" });
    for (const name of new Set(batch.map((c) => handle(c.url))))
      params.append("user_login", name);
    const resp = await fetch("https://api.twitch.tv/helix/streams?" + params, {
      headers: { "Client-Id": client, Authorization: "Bearer " + token.value },
      signal: AbortSignal.timeout(8000),
    });
    if (!resp.ok) {
      if (resp.status === 401) token = undefined;
      throw Error("Twitch Helix · " + resp.status);
    }
    const streams = (await resp.json()).data as {
      user_login: string;
      game_name: string;
    }[];
    await db.transaction(async (tx) => {
      for (const c of batch) {
        const on = streams.some(
          (s) =>
            s.user_login.toLowerCase() === handle(c.url) &&
            categories[c.game]?.includes(s.game_name.toLowerCase()),
        );
        await tx
          .update(broadcasts)
          .set({ liveUntil: new Date(Date.now() + (on ? 5 * 60000 : 0)) })
          .where(and(eq(broadcasts.id, c.id), eq(broadcasts.automatic, true)));
        if (on) count++;
      }
    });
  }
  return count;
}
