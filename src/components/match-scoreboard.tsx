import Link from "next/link";
import { CalendarDays } from "lucide-react";
import { ClubBadge, StatusPill } from "./ui";
import { LocalTime } from "./local-time";
import type { MatchOverview } from "@/lib/match-overview";
import "./match-scoreboard.css";

export function MatchScoreboard({ match }: { match: MatchOverview }) {
  const { m, t, a, b, game, phase, base } = match;
  const bye = m.status === "official" && (!a || !b);
  function side(club: typeof a) {
    return (
      <span className="scoreboard-team">
        <span className="scoreboard-emblem">
          <ClubBadge slug={club?.slug} tag={club?.tag ?? "—"} size={62} />
        </span>
        <span>{club?.name ?? (bye ? "Pase directo" : "Por decidir")}</span>
      </span>
    );
  }
  return (
    <header className="fixture-scoreboard">
      <div className="scoreboard-top">
        <Link href={base + "?vista=cuadro#cuadro"}>← Cuadro de {t.name}</Link>
        <StatusPill
          status={
            m.heldForBroadcast && m.status === "scheduled" ? "held" : m.status
          }
          label={bye ? "Pase directo" : undefined}
        />
      </div>
      <h1
        className="scoreboard-title"
        aria-label={
          (a?.name ?? "Por decidir") +
          " contra " +
          (b?.name ?? (bye ? "pase directo" : "Por decidir"))
        }
      >
        {side(a)}
        <span className="scoreboard-mid">
          {m.status === "official" && !bye ? (
            <b>
              {m.scoreA} – {m.scoreB}
            </b>
          ) : (
            <i>VS</i>
          )}
        </span>
        {side(b)}
      </h1>
      <div className="scoreboard-meta">
        <b>{phase}</b>
        <span>{game.name}</span>
        <span>BO{m.bestOf}</span>
        {m.scheduledAt && (
          <span>
            <CalendarDays size={14} />
            <LocalTime iso={m.scheduledAt.toISOString()} mode="datetime" />
          </span>
        )}
      </div>
    </header>
  );
}
