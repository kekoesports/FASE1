import { and, eq, inArray, isNotNull, isNull, ne } from "drizzle-orm";
import type { DB } from "@/db";
import { clubMembers, creatorProfiles, games, matches, notifications, players, registrations, streamRequests, tournaments } from "@/db/schema";

type Reader = DB | Parameters<Parameters<DB["transaction"]>[0]>[0];
type Stream = typeof streamRequests.$inferSelect;
export function streamStatus(r: Pick<Stream,"voteA"|"voteB">) {
  if (r.voteA === false || r.voteB === false) return "denied";
  return r.voteA && r.voteB ? "approved" : "pending";
}
export function streamOpen(status: string) {
  return ["scheduled","live","pending"].includes(status);
}
export async function casterChannel(db: Reader, user: number) {
  const [profile] = await db.select().from(creatorProfiles)
    .where(and(eq(creatorProfiles.userId,user),eq(creatorProfiles.status,"approved")));
  if (!profile || !URL.canParse(profile.channel)) return null;
  const url = new URL(profile.channel);
  return url.protocol === "https:" && !url.username && !url.password ? profile.channel : null;
}
function sameFixture(matchId:number, regA:number, regB:number) {
  return and(eq(streamRequests.matchId,matchId),eq(streamRequests.regA,regA),eq(streamRequests.regB,regB));
}
export function fixtureStreams(db: Reader, id:number, regA:number, regB:number) {
  return db.select({request:streamRequests}).from(streamRequests)
    .innerJoin(creatorProfiles,and(eq(creatorProfiles.userId,streamRequests.casterId),
      eq(creatorProfiles.channel,streamRequests.channel),eq(creatorProfiles.status,"approved")))
    .where(sameFixture(id,regA,regB)).orderBy(streamRequests.id);
}
type Command = { kind:"request"; regA:number; regB:number } | { kind:"vote"; request:number; allow:boolean };
export async function changeStream(db:DB, user:number, matchId:number, command:Command) {
  return db.transaction(async tx => {
    const [row] = await tx.select({m:matches, game:tournaments.gameId}).from(matches)
      .innerJoin(tournaments,eq(tournaments.id,matches.tournamentId))
      .innerJoin(games,eq(games.id,tournaments.gameId))
      .where(and(eq(matches.id,matchId),ne(tournaments.status,"draft"),ne(tournaments.status,"finished"),eq(games.visible,true)))
      .for("update",{of:matches});
    const a=row?.m.regAId, b=row?.m.regBId;
    if (!a || !b || !streamOpen(row.m.status)) return {error:"Este encuentro no admite solicitudes de stream."};
    const captains=await tx.select({reg:registrations.id, player:players.id, user:players.userId}).from(registrations)
      .innerJoin(clubMembers,and(eq(clubMembers.clubId,registrations.clubId),eq(clubMembers.gameId,row.game),
        eq(clubMembers.role,"captain"),isNull(clubMembers.leftAt)))
      .innerJoin(players,eq(players.id,clubMembers.playerId))
      .where(and(inArray(registrations.id,[a,b]),isNotNull(players.userId))).for("share",{of:clubMembers});
    if (command.kind === "request") {
      if (command.regA!==a || command.regB!==b) return {error:"Los rivales han cambiado. Revisa el encuentro antes de solicitarlo."};
      const channel=await casterChannel(tx,user);
      if (!channel) return {error:"Verifica tu canal en Creadores para solicitar el stream."};
      if (!captains.some(c=>c.reg===a) || !captains.some(c=>c.reg===b)) return {error:"Ambos clubes necesitan una capitanía con cuenta activa."};
      const [r]=await tx.insert(streamRequests).values({matchId,regA:a,regB:b,casterId:user,channel})
        .onConflictDoNothing().returning();
      if (!r) return {error:"Ya existe una solicitud de tu cuenta para este encuentro."};
      await tx.insert(notifications).values(captains.map(c=>({playerId:c.player,kind:"stream_request",
        title:"Solicitud de stream",body:"Un caster solicita retransmitir el partido #"+matchId+". Revisa su canal y decide por tu club.",
        dedupeKey:["stream",matchId,r.id,c.player].join(":")}))).onConflictDoNothing();
      return {ok:"Solicitud enviada a ambas capitanías."};
    }
    const cap=captains.find(c=>c.user===user);
    const [r]=await tx.select().from(streamRequests).where(and(sameFixture(matchId,a,b),eq(streamRequests.id,command.request)));
    if (!cap || !r || (await casterChannel(tx,r.casterId))!==r.channel) return {error:"Solicitud no disponible para esta capitanía."};
    const local=cap.reg===a;
    const ownVote=local?r.voteA:r.voteB;
    const withdrawing=ownVote===true && !command.allow;
    if (streamStatus(r)==="denied" || (ownVote!==null && !withdrawing) || (local?r.signerB:r.signerA)===user)
      return {error:"La decisión ya está registrada o corresponde a la otra capitanía."};
    await tx.update(streamRequests).set(local?{voteA:command.allow,signerA:user}:{voteB:command.allow,signerB:user}).where(eq(streamRequests.id,r.id));
    return {ok:command.allow?"Permiso de tu club registrado.":"El stream no está autorizado."};
  });
}
