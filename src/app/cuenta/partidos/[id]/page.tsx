import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/guard";
import { getDb } from "@/db";
import { readRoom } from "@/lib/match-chat";
import { Shell } from "@/components/shell";
import { Container, StatusPill } from "@/components/ui";
import { MessageCircle } from "lucide-react";
import { MatchChat } from "./chat";
export const metadata = {
  title: "Sala de partido",
  robots: { index: false, follow: false },
};
export default async function Partido({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  if (!/^\d{1,9}$/.test(id)) notFound();
  const user = await requireUser("/cuenta/partidos/" + id);
  const data =
    user.player && (await readRoom(getDb(), user.player.id, Number(id)));
  if (!data) notFound();
  const { room } = data;
  return (
    <Shell>
      <Container className="match-room">
        <Link
          className="link"
          href={"/" + room.game + "/torneos/" + room.slug + "?vista=cuadro"}
        >
          ← Cuadro de {room.tournament}
        </Link>
        <header>
          <p className="overline">
            <MessageCircle size={15} /> Sala privada · Ronda {room.round}
          </p>
          <h1>
            {room.a} <i>vs</i> {room.b}
          </h1>
          <StatusPill status={room.status} />
        </header>
        <MatchChat key={room.id} initial={data} />
      </Container>
    </Shell>
  );
}
