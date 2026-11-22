import {MatchPreparation} from "@/components/match-preparation";
import {clubMembers} from "@/db/schema";
import {and,eq,isNull} from "drizzle-orm";
import { ReportButton } from "@/components/support-desk";
import { roomKey } from "@/lib/match-chat";
import {roomAccess} from "@/lib/room-access";
import {RoomEvidence} from "./evidence";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/guard";
import { getDb } from "@/db";
import { readRoom } from "@/lib/match-chat";
import { Shell } from "@/components/shell";
import { Container } from "@/components/ui";
import { matchOverview } from "@/lib/match-overview";
import { MatchScoreboard } from "@/components/match-scoreboard";
import { MatchChat } from "./chat";
export const metadata = {
  title: "Sala de partido",
  robots: { index: false, follow: false },
};
export default async function Partido({
  params, searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams:Promise<{ok?:string;error?:string}>;
}) {
  const { id } = await params;
  if (!/^\d{1,9}$/.test(id)) notFound();
  await requireUser("/cuenta/partidos/" + id);
  const access=await roomAccess();
  const data=access && await readRoom(getDb(),access.actor,Number(id));
  if (!data) notFound();
  const { room } = data;
  const overview=await matchOverview(room.id);
  if (!overview) notFound();
  const captain=typeof access?.actor==="number"&&room.ownReg?(await getDb().select().from(clubMembers).where(and(eq(clubMembers.playerId,access.actor),eq(clubMembers.clubId,room.ownReg===room.regA?room.clubA:room.clubB),eq(clubMembers.role,"captain"),isNull(clubMembers.leftAt)))).some(m=>m.gameId===room.gameId):false;
  return (
    <Shell game={room.game}>
      <Container className="match-room">
        <MatchScoreboard match={overview}/>
        <Link className="link" href={"/partidos/"+room.id}>Ver ficha pública del encuentro ↗</Link>
        {access?.staff && room.status === "official" && <Link className="link" href={"/admin/partidos/"+id+"/acta"}>Revisar acta y capturas ↗</Link>}
        {access?.staff && <Link href="/admin/partidos" className="link">← Arbitraje · Volver a partidos</Link>}
        {!access?.staff && <ReportButton room={{id:room.id,key:roomKey(room)}}/>}
        <MatchPreparation id={room.id} own={room.ownReg} game={room.game} teamA={room.a} teamB={room.b} canEdit={captain}/>
        <MatchChat key={room.id} initial={data} />
        <RoomEvidence room={room} notice={await searchParams}/>
      </Container>
    </Shell>
  );
}
