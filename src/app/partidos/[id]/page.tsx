import Link from "next/link";
import { AkrosMatchPanel } from "@/components/akros-match-panel";
import { isAkrosEdition } from "@/lib/akros-match";
import { isCreatorDemo } from "@/lib/creator-demo";
import { notFound } from "next/navigation";
import { Flash } from "@/components/flash";
import { FixtureLineups } from "@/components/fixture-lineups";
import { getDb } from "@/db";
import { RoomMonitor } from "@/components/room-monitor";
import { roomAccess } from "@/lib/room-access";
import { readRoom, roomKey } from "@/lib/match-chat";
import { and, eq, isNull } from "drizzle-orm";
import { clubMembers } from "@/db/schema";
import { MatchStream } from "@/components/match-stream";
import { MatchChat } from "./chat";
import { RoomEvidence } from "./evidence";
import { MatchPreparation } from "@/components/match-preparation";
import { ReportButton } from "@/components/support-desk";
import { latestSheets } from "@/lib/map-sheets";

import { matchOverview } from "@/lib/match-overview";
import { pageMeta } from "@/lib/seo";
import { MatchScoreboard } from "@/components/match-scoreboard";
import { MatchResultDesk } from "@/components/match-result-desk";
import { Shell } from "@/components/shell";
import { Container } from "@/components/ui";

type Props = { params: Promise<{ id: string }> };
async function fixture(params: Props["params"]) {
  const { id } = await params;
  if (!/^\d{1,9}$/.test(id)) notFound();
  const match = await matchOverview(Number(id));
  if (!match) notFound();
  return match;
}
export async function generateMetadata({ params }: Props) {
  const { m, t, a, b, phase } = await fixture(params);
  return pageMeta(
    `${a?.name ?? "Por decidir"} contra ${b?.name ?? "Por decidir"} · ${phase}`,
    `Encuentro de ${t.name}. Horario, alineaciones y resultado oficial.`,
    "/partidos/" + m.id,
  );
}
export default async function MatchPage({
  params,
  searchParams,
}: Props & { searchParams: Promise<{ ok?: string; error?: string }> }) {
  const match = await fixture(params),
    { m, t, a, b, base, game } = match;
  const db = getDb();
  const [[sheet], access] = await Promise.all([
    m.status === "official" && a && b ? latestSheets(db, [m.id]) : [],
    roomAccess(),
  ]);
  const monitor =
    m.status !== "official" ||
    (!!m.officialAt && Date.now() - m.officialAt.getTime() < 3600000);
  const data = access && a && b ? await readRoom(db, access.actor, m.id) : null;
  const room = data?.room;
  const captain =
    room?.ownReg &&
    typeof access?.actor === "number"
      ? (
          await db
            .select({ id: clubMembers.id })
            .from(clubMembers)
            .where(
              and(
                eq(clubMembers.playerId, access.actor),
                eq(clubMembers.gameId, room.gameId),
                eq(
                  clubMembers.clubId,
                  room.ownReg === room.regA ? room.clubA : room.clubB,
                ),
                eq(clubMembers.role, "captain"),
                isNull(clubMembers.leftAt),
              ),
            )
        ).length > 0
      : false;
  return (
    <Shell game={game.slug}>
      <Container className="fixture-public">
        <MatchScoreboard match={match} />
        {isAkrosEdition(t.slug) && ["live","review","official"].includes(m.status) && isCreatorDemo() && <AkrosMatchPanel id={m.id} version={m.version} official={m.status==="official"} staff={!!access?.staff} captainSide={captain ? (room?.ownReg===m.regAId ? a?.name : b?.name) : undefined}/>}
        {room && <p className="overline">{access?.staff ? "Organización" : captain ? "Capitanía" :
          room.ownReg == null ? "Arbitraje asignado" : m.prep?.coaches?.[room.ownReg]===access?.actor ? "Coach del partido" : "Jugador convocado"}</p>}
        <Flash {...await searchParams} />
        {(room || sheet) && (
          <nav className="fixture-tools" aria-label="Acciones del encuentro">
            {sheet && (
              <Link
                className="cta secondary"
                href={
                  base + "?vista=estadisticas&partido=" + m.id + "#acta-" + m.id
                }
              >
                Ver acta oficial ↗
              </Link>
            )}
            {room && (
              <Link className="cta secondary" href="#chat">
                Ir al chat ↓
              </Link>
            )}
            {room?.ownReg && !access?.staff && (
              <ReportButton room={{ id: room.id, key: roomKey(room) }} />
            )}
            {room && access?.staff && (
              <Link className="link" href="/admin/partidos">
                Arbitraje ↗
              </Link>
            )}
            {room && access?.staff && m.status === "official" && (
              <Link className="link" href={`/admin/partidos/${m.id}/acta`}>
                Revisar acta y capturas ↗
              </Link>
            )}
          </nav>
        )}
        <MatchStream match={match} />
        {captain && room && <MatchResultDesk match={match} club={room.ownReg===room.regA?room.clubA:room.clubB}/>}
        {sheet?.mapSheet?.length ? (
          <section className="hub-panel">
            <h2>Resultados por mapa</h2>
            <ol>
              {sheet.mapSheet.map((map, i) => (
                <li key={i}>
                  {map.name}{map.rounds && " · "+map.rounds.join("–")+" rondas"} · Victoria de{" "}
                  {map.winner === "A" ? a?.name : b?.name}
                </li>
              ))}
            </ol>
          </section>
        ) : null}
        {room && (
          <MatchPreparation
            match={match}
            own={room.ownReg}
            game={room.game}
            teamA={room.a}
            teamB={room.b}
            canEdit={captain}
          />
        )}
        <FixtureLineups
          match={match}
          editorReg={captain ? room?.ownReg : null}
          lines={sheet?.playerSheet ?? null}
          canEdit={!!access?.staff}
        />
        {data && <MatchChat key={roomKey(data.room)} initial={data} />}
        {room && <RoomEvidence room={room} />}
        {(monitor || room) && a && b && <RoomMonitor intervalMs={access ? 6000 : 30000} />}
        <Link className="link" href={base}>
          Ver {t.name} ↗
        </Link>
      </Container>
    </Shell>
  );
}
