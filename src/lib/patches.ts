import type { DB } from "@/db";
import { patchNotes } from "@/db/schema";
const sources = {
  valorant: "https://playvalorant.com/es-es/news/tags/patch-notes/",
  "league-of-legends":
    "https://www.leagueoflegends.com/es-es/news/tags/patch-notes/",
};
async function request(url: string) {
  const r = await fetch(url, {
    signal: AbortSignal.timeout(12000),
    cache: "no-store",
  });
  if (!r.ok) throw Error("Fuente no disponible: " + r.status);
  return r;
}
function categories(body: string) {
  const hints = [];
  if (/\b(mapas?|maps?|rotation|rotación)\b/i.test(body))
    hints.push("Mapas · revisar el pool fijado para la edición");
  if (/agentes?|agents?/i.test(body))
    hints.push("Agentes · revisar habilidades y composición");
  if (/campeones|champions|objetos|items/i.test(body))
    hints.push("Campeones u objetos · revisar selecciones y builds");
  if (/errores|bugs?|fix(ed|es)?|correcciones/i.test(body))
    hints.push(
      "Correcciones · contrastar incidencias conocidas antes de reclamar",
    );
  return (
    hints.join(". ") ||
    "Leer las notas oficiales antes de fijar la versión de la jornada."
  );
}
export async function syncPatches(db: DB) {
  const results = await Promise.allSettled(
    ["valorant", "league-of-legends", "counter-strike-2"].map(async (game) => {
      let version: string,
        url: string,
        body: string,
        focus = "";
      if (game === "counter-strike-2") {
        const [build, news] = await Promise.all([
          request(
            "https://api.steampowered.com/ISteamApps/UpToDateCheck/v1/?appid=730&version=1",
          ).then((r) => r.json()),
          request(
            "https://api.steampowered.com/ISteamNews/GetNewsForApp/v2/?appid=730&count=30&feeds=steam_community_announcements",
          ).then((r) => r.json()),
        ]);
        const post = news.appnews.newsitems.find((p: { title: string }) =>
          /update|release notes/i.test(p.title),
        );
        if (!post || !build.response?.required_version)
          throw Error("Sin versión de Valve");
        version =
          build.response.message?.match(/\d+(?:\.\d+){2,}/)?.[0] ??
          String(build.response.required_version);
        const target = new URL(post.url);
        if (
          ![
            "steamstore-a.akamaihd.net",
            "steamcommunity.com",
            "store.steampowered.com",
          ].includes(target.hostname)
        )
          throw Error("Fuente externa de Steam");
        url = target.href;
        body = post.contents;
        const maps = [
          ...body.matchAll(/\[p\]([A-Z][A-Za-z0-9 -]{1,24})\[\/p\]\[list\]/g),
        ].map((m) => m[1]);
        if (maps.length)
          focus =
            "Mapas mencionados por Valve: " +
            [...new Set(maps)].slice(0, 5).join(", ") +
            ". ";
      } else {
        const listing = sources[game as keyof typeof sources],
          html = await (await request(listing)).text();
        const path = [...html.matchAll(/href="([^"]*\/game-updates\/[^"]+)"/g)]
          .map((x) => x[1])
          .find((x) => /patch[-\d]|patch-notes-\d/i.test(x));
        if (!path) throw Error("Índice de notas sin versión");
        const target = new URL(path, listing);
        if (target.origin !== new URL(listing).origin)
          throw Error("Origen no oficial");
        url = target.href;
        const article = await (await request(url)).text(),
          title = article.match(/<title[^>]*>([^<]+)/i)?.[1] ?? "";
        version =
          title.match(/\d{1,2}[.,]\d{1,2}/)?.[0]?.replace(",", ".") ?? "";
        if (!version) throw Error("Título sin número de parche");
        const subjects =
          game === "league-of-legends"
            ? [
                ...article.matchAll(
                  /href="https:\/\/www\.leagueoflegends\.com\/[^"]*\/champions\/[^"]+">([^<>]{2,32})<\/a><\/h3>/g,
                ),
              ].map((m) => m[1])
            : [
                ...((article.split("ACTUALIZACIONES DE AGENTES").at(1) ?? "")
                  .split("</h2>")[1]
                  ?.matchAll(
                    /<li>([\p{L}][\p{L} .-]{1,20})<ul><li>[^<>]*<ul>/gu,
                  ) ?? []),
              ].map((m) => m[1]);
        if (subjects.length)
          focus =
            (game === "league-of-legends"
              ? "Campeones con cambios"
              : "Agentes con cambios") +
            ": " +
            [...new Set(subjects)].slice(0, 6).join(", ") +
            ". ";
        body = [...article.matchAll(/<h[234][^>]*>(.*?)<\/h[234]>/gs)]
          .map((x) => x[1].replace(/<[^>]*>/g, " "))
          .join(" ");
      }
      const entry = {
        game,
        version,
        url,
        impact: focus + categories(body),
        checkedAt: new Date(),
      };
      await db
        .insert(patchNotes)
        .values(entry)
        .onConflictDoUpdate({ target: patchNotes.game, set: entry });
      return game;
    }),
  );
  return results.map((r, i) =>
    r.status === "fulfilled"
      ? r.value
      : "Pendiente " + ["VALORANT", "LoL", "CS2"][i] + ": " + String(r.reason),
  );
}
