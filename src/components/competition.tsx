import type { ViewerData } from "brackets-viewer";
import { BracketViewer } from "./bracket-viewer";
import { BracketActions } from "./bracket-actions";
import Link from "next/link";
import type { StandingRow } from "@/db/schema";
import type { matchesWithClubs } from "@/lib/queries";
import { clubBadgeImage, ClubBadge, StatusPill } from "./ui";
import { LocalTime } from "./local-time";
import { placementLabel } from "@/lib/format";

type MatchRowData = Awaited<ReturnType<typeof matchesWithClubs>>[number];

export function matchStatusKey(m: MatchRowData["m"]) {
  if (m.heldForBroadcast && m.status !== "official" && m.status !== "live") return "held";
  return m.status;
}

const roundName = (round: number, rounds: number) =>
  round === rounds ? "Final" : round === rounds - 1 ? "Semifinal" : round === rounds - 2 ? "Cuartos de final" : `Ronda ${round}`;

export function MatchList({ rows, rounds }: { rows: MatchRowData[]; rounds?: Record<number, number> }) {
  if (!rows.length) return <p className="m-0 py-6 text-muted">No hay partidos programados.</p>;
  return (
    <ul className="m-0 flex list-none flex-col p-0">
      {rows.map((r, i) => (
        <li key={r.m.id} className={`flex flex-wrap items-center gap-x-5 gap-y-2 py-4 ${i ? "border-t border-line" : ""}`}>
          <div className="flex w-[104px] shrink-0 flex-col">
            {r.m.scheduledAt && <>
              <span className="text-[13px] text-muted"><LocalTime iso={r.m.scheduledAt.toISOString()} mode="day" /></span>
              <span className="tnum font-mono text-xl font-semibold"><LocalTime iso={r.m.scheduledAt.toISOString()} /></span>
            </>}
          </div>
          <div className="flex min-w-0 flex-[1_1_260px] flex-col gap-0.5">
            <span className="text-[19px] font-semibold">
              {r.a ? <Link className="calendar-club" href={"/clubes/"+r.a.slug}><ClubBadge slug={r.a.slug} tag={r.a.tag} size={30}/>{r.a.name}</Link> : "Por decidir"} {r.m.status === "official" || r.m.status === "review" ? <span className="tnum font-mono">{r.m.scoreA ?? "–"}–{r.m.scoreB ?? "–"}</span> : "–"} {r.b ? <Link className="calendar-club" href={"/clubes/"+r.b.slug}><ClubBadge slug={r.b.slug} tag={r.b.tag} size={30}/>{r.b.name}</Link> : "Por decidir"}
            </span>
            <span className="text-[13px] text-muted">{r.t.name} · {rounds ? roundName(r.m.round, rounds[r.t.id] ?? r.m.round) : `Ronda ${r.m.round}`}</span>
          </div>
          <StatusPill status={matchStatusKey(r.m)} />
        </li>
      ))}
    </ul>
  );
}

export function Bracket({
  rows,
  rooms,
  staff,
  base,
}: {
  rows: MatchRowData[];
  rooms: number[];
  staff: boolean;
  base: string;
}) {
  const rounds = Math.max(0, ...rows.map((r) => r.m.round));
  if (!rounds)
    return (
      <p className="text-muted">El cuadro se genera al cerrar el check-in.</p>
    );
  const ordered = [...rows].sort(
    (a, b) => a.m.round - b.m.round || a.m.position - b.m.position,
  );
  const edition = ordered[0].t;
  const clubs = new Map<
    number,
    {
      id: number;
      slug: string;
      name: string;
      tag: string;
      image: string | null;
    }
  >();
  const actions = ordered.map((r) => {
    const { m, a, b } = r;
    for (const club of [a, b])
      if (club)
        clubs.set(club.id, {
          id: club.id,
          slug: club.slug,
          name: club.name,
          tag: club.tag,
          image: clubBadgeImage(club.slug),
        });
    const official = m.status === "official";
    return {
      id: m.id,
      official,
      room: rooms.includes(m.id),
      label: (a?.name || "Por decidir") + " – " + (b?.name || "Por decidir"),
      state: official
        ? a && b
          ? "Oficial"
          : "Pase directo"
        : m.status === "review"
          ? "En revisión"
          : m.status === "live"
            ? "En juego"
            : m.heldForBroadcast
              ? "En espera de emisión"
              : "Pendiente",
      sheet:
        official && a && b
          ? staff
            ? "/admin/partidos/" + m.id + "/acta"
            : base + "?vista=estadisticas&partido=" + m.id + "#acta-" + m.id
          : null,
    };
  });
  const byId = new Map(actions.map((a) => [a.id, a]));
  const data: ViewerData = {
    stages: [
      {
        id: edition.id,
        tournament_id: edition.id,
        name: edition.name,
        type: "single_elimination",
        number: 1,
        settings: { size: 2 ** rounds },
      },
    ],
    participants: [...clubs.values()].map((c) => ({
      id: c.id,
      name: c.name,
      tournament_id: edition.id,
    })),
    matchGames: [],
    matches: ordered.map(({ m, a, b }) => {
      const opponent = (
        club: typeof a,
        reg: number | null,
        score: number | null,
      ): ViewerData["matches"][number]["opponent1"] => {
        if (!club) return m.status === "official" ? null : { id: null };
        return {
          id: club.id,
          score: score ?? undefined,
          result:
            m.status === "official"
              ? reg === m.winnerRegId
                ? "win"
                : "loss"
              : undefined,
        };
      };
      return {
        id: m.id,
        stage_id: edition.id,
        group_id: 1,
        round_id: m.round,
        number: m.position + 1,
        child_count: 0,
        status:
          m.status === "official"
            ? 4
            : m.status === "live" || m.status === "review"
              ? 3
              : a && b
                ? 2
                : a || b
                  ? 1
                  : 0,
        opponent1: opponent(a, m.regAId, m.scoreA),
        opponent2: opponent(b, m.regBId, m.scoreB),
      };
    }),
  };
  return (
    <BracketViewer
      data={data}
      matches={actions}
      clubs={[...clubs.values()]}
      rounds={Array.from({ length: rounds }, (_, i) =>
        roundName(i + 1, rounds),
      )}
    >
      <div className="overflow-x-auto pb-2">
        <div
          className="grid gap-6"
          style={{
            gridTemplateColumns: `repeat(${rounds}, minmax(220px, 1fr))`,
          }}
        >
          {Array.from({ length: rounds }, (_, i) => i + 1).map((round) => (
            <section
              key={round}
              aria-label={roundName(round, rounds)}
              className="flex flex-col gap-3"
            >
              <h3 className="m-0 font-mono text-[13px] font-medium uppercase tracking-[0.08em] text-muted">
                {roundName(round, rounds)}
              </h3>
              <div className="flex flex-1 flex-col justify-around gap-3">
                {rows
                  .filter((r) => r.m.round === round)
                  .map((r) => {
                    const st = matchStatusKey(r.m);
                    const win = (side: "a" | "b") =>
                      r.m.status === "official" &&
                      r.m.winnerRegId ===
                        (side === "a" ? r.m.regAId : r.m.regBId);
                    return (
                      <div
                        key={r.m.id}
                        className={`flex flex-col gap-1.5 rounded-xl border p-3.5 ${st === "review" ? "border-warn" : st === "live" ? "border-2 border-brand" : st === "held" ? "border-dashed border-muted" : "border-line"} bg-surface`}
                      >
                        {(["a", "b"] as const).map((side) => {
                          const club = side === "a" ? r.a : r.b;
                          const score = side === "a" ? r.m.scoreA : r.m.scoreB;
                          return (
                            <div
                              key={side}
                              className={`flex items-center justify-between gap-3 ${win(side) ? "font-semibold" : r.m.status === "official" ? "text-muted" : ""}`}
                            >
                              <span className="flex min-w-0 items-center gap-2 truncate">
                                {club ? (
                                  <>
                                    <ClubBadge
                                      slug={club.slug}
                                      tag={club.tag}
                                      size={24}
                                    />
                                    <Link
                                      href={`/clubes/${club.slug}`}
                                      className="truncate no-underline hover:underline"
                                    >
                                      {club.name}
                                    </Link>
                                  </>
                                ) : (
                                  <span className="text-muted">
                                    {r.m.status === "official" &&
                                    r.m.winnerRegId
                                      ? "Pase directo"
                                      : "Por decidir"}
                                  </span>
                                )}
                              </span>
                              <span className="tnum font-mono">
                                {score ?? ""}
                              </span>
                            </div>
                          );
                        })}
                        <BracketActions match={byId.get(r.m.id)!} />
                        {st !== "official" &&
                          st !== "pending" &&
                          st !== "scheduled" && (
                            <span className="pt-1">
                              <StatusPill status={st} />
                            </span>
                          )}
                      </div>
                    );
                  })}
              </div>
            </section>
          ))}
        </div>
      </div>
    </BracketViewer>
  );
}

export function StandingsTable({ rows, limit, detailed = true, slugs={}, previous }: { slugs?:Record<number,string>;previous?:Record<number,number>;rows: StandingRow[]; limit?: number; detailed?: boolean }) {
  const list = limit ? rows.slice(0, limit) : rows;
  if (!detailed) {
    return (
      <ol className="m-0 flex list-none flex-col p-0">
        {list.map((r) => (
          <li key={r.clubId} className="flex items-center gap-3 border-t border-line py-3">
            <span className={`tnum w-7 font-mono text-lg font-semibold ${r.position === 1 ? "text-[var(--accent)]" : "text-muted"}`}>{r.position}{r.shared ? "=" : ""}</span>
            <ClubBadge tag={r.tag} slug={slugs[r.clubId]} />
            <span className="flex-1 text-[17px] font-semibold">{r.clubName}</span>
            <span className="tnum font-mono text-lg font-semibold">{r.total}</span>
          </li>
        ))}
      </ol>
    );
  }
  return (
    <div className="overflow-hidden rounded-[var(--radius-card)] border border-line bg-surface">
      <div className="grid grid-cols-[56px_1fr_80px] gap-3 border-b border-line px-5 py-3.5 text-[13px] text-muted">
        <span>Puesto</span><span>Club</span><span className="text-right">Puntos</span>
      </div>
      {list.map((r) => (
        <details key={r.clubId} className="group border-b border-line last:border-b-0">
          <summary className="grid min-h-14 cursor-pointer list-none grid-cols-[56px_1fr_80px] items-center gap-3 px-5 py-2.5 hover:bg-surface-2 [&::-webkit-details-marker]:hidden">
            <span className="tnum font-mono text-lg font-semibold">{r.position}{r.shared ? " =" : ""}</span>
            <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <ClubBadge tag={r.tag} slug={slugs[r.clubId]} size={32} />
              <span className="text-[17px] font-semibold">{r.clubName}</span>{previous&&<Movement rank={r.position} before={previous[r.clubId]}/>}
              {r.tiebreak && <span className="rounded-full border border-line px-2 py-0.5 text-xs text-muted">Desempate aplicado</span>}
              <span className="text-[13px] text-muted group-open:hidden">Ver desglose</span>
            </span>
            <span className="tnum text-right font-mono text-xl font-semibold">{r.total}</span>
          </summary>
          <div className="flex flex-col gap-3 bg-surface-2 px-5 pb-5 pt-2 sm:pl-[88px]">
            <span className="font-mono text-xs uppercase tracking-[0.08em] text-muted">De dónde salen los {r.total} puntos</span>
            <div className="grid gap-3 [grid-template-columns:repeat(auto-fit,minmax(min(240px,100%),1fr))]">
              {r.breakdown.map((b) => (
                <div key={b.tournamentId} className="flex flex-col gap-1.5 rounded-xl border border-line bg-surface p-4">
                  <div className="flex items-baseline justify-between gap-3"><span className="font-semibold">{b.tournamentName} · {placementLabel(b.placement)}</span><span className="tnum font-mono text-lg font-semibold">+{b.points}</span></div>
                  <span className="text-sm text-muted">Plantilla: {b.roster.join(", ")}</span>
                </div>
              ))}
              {r.tiebreak && <div className="flex flex-col gap-1.5 rounded-xl border border-line bg-surface p-4"><span className="font-semibold">Empate a {r.total}</span><span className="text-sm text-muted">{r.tiebreak}.</span></div>}
            </div>
          </div>
        </details>
      ))}
    </div>
  );
}

function Movement({rank,before}:{rank:number;before?:number}){const delta=before===undefined?null:before-rank;return <small className="rank-movement" data-rise={!!delta&&delta>0} aria-label={delta===null?"Primera aparición":delta===0?"Mantiene su puesto":(delta>0?"Sube ":"Baja ")+Math.abs(delta)+" puestos"}>{delta===null?"Nuevo":delta===0?"＝":delta>0?"↑ +"+delta:"↓ "+delta}</small>}
