"use server";
import { getDb } from "@/db";
import { back, requireUser } from "@/lib/guard";
import { DomainError } from "@/lib/competition";
import { isCreatorDemo } from "@/lib/creator-demo";
import { reserveHost } from "@/lib/cs2-host";
import { prepareMatch } from "@/lib/room-prep";
import { eq } from "drizzle-orm";
import { matches,tournaments,games } from "@/db/schema";
import { requireRosterIdentity } from "@/lib/player-identity";

export async function updateMatchPrep(f: FormData) {
  const u = await requireUser(),
    id = Number(f.get("id")),
    path = "/partidos/" + id;
  if (!u.player) back(path, "error", "Necesitas una ficha de jugador.");
  try {
    const player=u.player.id;
    const decision={
      id,
      reg: Number(f.get("reg")),
      op: String(f.get("op")),
      version: Number(f.get("version")),
      coach: f.has("coach")
        ? f.get("coach") === ""
          ? null
          : Number(f.get("coach"))
        : undefined,
      values: f.getAll("choice").map(String),
    };
    await getDb().transaction(async tx=>{
      await prepareMatch(tx,player,decision);
      if(decision.op==="lineup"){
        const [game]=await tx.select({slug:games.slug}).from(matches).innerJoin(tournaments,eq(tournaments.id,matches.tournamentId)).innerJoin(games,eq(games.id,tournaments.gameId)).where(eq(matches.id,id));
        await requireRosterIdentity(tx,game.slug,decision.values.map(Number));
      }
    });
    if (isCreatorDemo())
      await getDb().transaction((tx) =>
        reserveHost(tx, id, "192.0.2.10:27015", true),
      );
  } catch (e) {
    if (e instanceof DomainError) back(path, "error", e.message);
    throw e;
  }
  back(path, "ok", "Decisión guardada.");
}
