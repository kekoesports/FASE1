import { z } from "zod";
import type { PersonalTotals } from "@/db/schema";
export type Provider = "steam" | "riot";
export function isProvider(v: string): v is Provider {
  return v === "steam" || v === "riot";
}
export function ready(provider: Provider) {
  return (
    provider === "steam" ||
    Boolean(process.env.RIOT_CLIENT_ID && process.env.RIOT_CLIENT_SECRET)
  );
}
export function callbackOrigin(host: string) {
  if (process.env.FASE1_PUBLIC_ORIGIN) {
    const u = new URL(process.env.FASE1_PUBLIC_ORIGIN);
    if (u.protocol === "https:") return u.origin;
  }
  if (/^(localhost|127\.0\.0\.1):\d{2,5}$/.test(host)) return "http://" + host;
  throw Error("Configura el origen HTTPS de FASE1.");
}
export const steamEndpoint = "https://steamcommunity.com/openid/login";
const oid = "http://specs.openid.net/auth/2.0";
export function authorization(
  provider: Provider,
  origin: string,
  state: string,
) {
  const callback = origin + "/cuenta/conexiones/" + provider + "/callback";
  if (provider === "steam") {
    const u = new URL(steamEndpoint);
    u.search = new URLSearchParams({
      "openid.ns": oid,
      "openid.mode": "checkid_setup",
      "openid.identity": oid + "/identifier_select",
      "openid.claimed_id": oid + "/identifier_select",
      "openid.return_to": callback + "?state=" + state,
      "openid.realm": origin + "/",
    }).toString();
    return u.href;
  }
  const u = new URL("https://auth.riotgames.com/authorize");
  u.search = new URLSearchParams({
    response_type: "code",
    scope: "openid",
    redirect_uri: callback,
    client_id: process.env.RIOT_CLIENT_ID!,
    state,
  }).toString();
  return u.href;
}
async function request(url: string, init: RequestInit = {}) {
  const res = await fetch(url, {
    ...init,
    cache: "no-store",
    redirect: "error",
    signal: AbortSignal.timeout(10000),
  });
  if (!res.ok) throw Error("Proveedor no disponible");
  return res;
}
export async function verifiedIdentity(
  provider: Provider,
  origin: string,
  params: URLSearchParams,
  state: string,
) {
  const callback = origin + "/cuenta/conexiones/" + provider + "/callback";
  if (provider === "steam") {
    const claimed = params.get("openid.claimed_id") ?? "",
      id = /^https:\/\/steamcommunity\.com\/openid\/id\/(\d{17})$/.exec(
        claimed,
      )?.[1];
    const signed = new Set(params.get("openid.signed")?.split(","));
    if (
      !id ||
      params.get("openid.mode") !== "id_res" ||
      params.get("openid.ns") !== oid ||
      params.get("openid.identity") !== claimed ||
      params.get("openid.op_endpoint") !== steamEndpoint ||
      params.get("openid.return_to") !== callback + "?state=" + state ||
      ![
        "op_endpoint",
        "return_to",
        "response_nonce",
        "claimed_id",
        "identity",
        "assoc_handle",
      ].every((k) => signed.has(k))
    )
      throw Error();
    const data = new URLSearchParams();
    for (const [k, v] of params)
      if (k.startsWith("openid.")) {
        if (data.has(k)) throw Error();
        data.set(k, v);
      }
    data.set("openid.mode", "check_authentication");
    const res = await request(steamEndpoint, { method: "POST", body: data });
    if (!/^is_valid:true\r?$/m.test(await res.text())) throw Error();
    return { subject: id, label: "Steam · " + id };
  }
  const code = params.get("code");
  if (!code || !ready("riot")) throw Error();
  const response = await request("https://auth.riotgames.com/token", {
    method: "POST",
    headers: {
      Authorization:
        "Basic " +
        Buffer.from(
          process.env.RIOT_CLIENT_ID + ":" + process.env.RIOT_CLIENT_SECRET,
        ).toString("base64"),
    },
    body: new URLSearchParams({
      grant_type: "authorization_code",
      code,
      redirect_uri: callback,
    }),
  });
  const { access_token } = z
    .object({ access_token: z.string().min(1) })
    .parse(await response.json());
  const me = await request(
    "https://europe.api.riotgames.com/riot/account/v1/accounts/me",
    { headers: { Authorization: "Bearer " + access_token } },
  );
  const p = z
    .object({
      puuid: z.string().min(1).max(160),
      gameName: z.string(),
      tagLine: z.string(),
    })
    .parse(await me.json());
  return { subject: p.puuid, label: p.gameName + "#" + p.tagLine };
}
export function statsReady(p: Provider) {
  return !!(p === "steam"
    ? process.env.STEAM_WEB_API_KEY
    : process.env.RIOT_API_KEY);
}
export async function fetchPersonalStats(
  provider: Provider,
  subject: string,
): Promise<PersonalTotals> {
  if (!statsReady(provider)) throw Error();
  if (provider === "steam") {
    const q = new URLSearchParams({
      key: process.env.STEAM_WEB_API_KEY!,
      steamid: subject,
      appid: "730",
    });
    const res = await request(
      "https://api.steampowered.com/ISteamUserStats/GetUserStatsForGame/v2/?" +
        q,
    );
    const { playerstats: p } = z
      .object({
        playerstats: z.object({
          steamID: z.string(),
          stats: z.array(z.object({ name: z.string(), value: z.number() })),
        }),
      })
      .parse(await res.json());
    if (p.steamID !== subject) throw Error();
    const names: Record<string, string> = {
      total_kills: "Bajas",
      total_deaths: "Muertes",
      total_wins: "Victorias",
      total_rounds_played: "Rondas",
    };
    const rows = p.stats
      .filter((s) => Object.hasOwn(names, s.name))
      .map((s) => ({ label: names[s.name], value: s.value }));
    if (!rows.length) throw Error();
    return rows;
  }
  const headers = { "X-Riot-Token": process.env.RIOT_API_KEY! },
    base = "https://eu.api.riotgames.com/val/match/v1/";
  const list = await request(
    base + "matchlists/by-puuid/" + encodeURIComponent(subject),
    { headers },
  );
  const { history } = z
    .object({
      history: z.array(
        z.object({ matchId: z.string(), gameStartTimeMillis: z.number() }),
      ),
    })
    .parse(await list.json());
  const latest = history.sort(
    (a, b) => b.gameStartTimeMillis - a.gameStartTimeMillis,
  )[0];
  if (!latest) throw Error();
  const match = await request(
    base + "matches/" + encodeURIComponent(latest.matchId),
    { headers },
  );
  const data = z
    .object({
      players: z.array(
        z.object({
          puuid: z.string(),
          stats: z
            .object({
              kills: z.number(),
              deaths: z.number(),
              assists: z.number(),
            })
            .nullish(),
        }),
      ),
    })
    .parse(await match.json());
  const stats = data.players.find((p) => p.puuid === subject)?.stats;
  if (!stats) throw Error();
  return [
    { label: "Bajas", value: stats.kills },
    { label: "Muertes", value: stats.deaths },
    { label: "Asistencias", value: stats.assists },
  ];
}
