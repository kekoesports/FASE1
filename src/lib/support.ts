import {playerRooms} from "./match-chat";
import {admitted} from "./membership";
import { and, asc, desc, eq, inArray, isNull, or, sql } from "drizzle-orm";
import { getDb } from "@/db";
import {
  tickets,
  ticketPosts,
  supportFaq,
  clubMembers,
  matches,
  tournaments,
  games,
  matchShots,ticketProofs,
  players,
} from "@/db/schema";
import type { CurrentUser } from "./auth";
import { can } from "./permissions";
export type SupportUser = NonNullable<CurrentUser>;
export const isDesk = (u: SupportUser) => can(u.role, "disputes.resolve");
export function ticketScope(u: SupportUser) {
  if (isDesk(u)) return undefined;
  return or(
    eq(tickets.owner, u.id),
    sql`exists(select 1 from ${clubMembers} cm join ${matches} m on m.id=${tickets.matchId} join ${tournaments} t on t.id=m.tournament_id where ${tickets.disputeId} is not null and cm.club_id=${tickets.clubId} and cm.player_id=${u.player?.id ?? -1} and cm.game_id=t.game_id and cm.role='captain' and cm.left_at is null and exists(select 1 from clubs c where c.id=cm.club_id and c.admission='approved'))`,
  );
}
export async function supportFeed(
  u: SupportUser,
  id: number,
  matchId: number,
  after: number | null = null,
) {
  const db = getDb(),
    staff = isDesk(u),
    scope = ticketScope(u);
  const [list, [selected], context] = await Promise.all([
    db
      .select()
      .from(tickets)
      .where(scope)
      .orderBy(desc(tickets.updatedAt), desc(tickets.id))
      .limit(100),
    id
      ? db
          .select()
          .from(tickets)
          .where(and(eq(tickets.id, id), scope))
      : Promise.resolve([]),
    matchId
      ? db
          .select({
            slug: tournaments.slug,
            game: games.slug,
            phase: tournaments.status,
            deadline: tournaments.checkinClosesAt,
            timezone: tournaments.timezone,
          })
          .from(matches)
          .innerJoin(tournaments, eq(tournaments.id, matches.tournamentId))
          .innerJoin(games, eq(games.id, tournaments.gameId))
          .where(
            and(
              eq(matches.id, matchId),
              eq(games.visible, true),
              sql`${tournaments.status}<>'draft'`,
            ),
          )
      : Promise.resolve([]),
  ]);
  const c = context[0],
    scopes = c ? [c.game + "/" + c.slug, c.game, "global"] : ["global"];
  const canReadEvidence = staff || !!(selected?.matchId && u.player && (await playerRooms(db,u.player.id,{match:selected.matchId})).length);
  const member = await admitted(db,u.id);
  const [posts, faqs, events, [count], [fixture], evidence] = await Promise.all(
    [
      selected
        ? db
            .select({
              id: ticketPosts.id,
              writer: ticketPosts.writer,
              body: ticketPosts.body,
              internal: ticketPosts.internal,
              nick: players.nick,
            })
            .from(ticketPosts)
            .leftJoin(players, eq(players.userId, ticketPosts.author))
            .where(
              and(
                eq(ticketPosts.ticketId, selected.id),
                staff ? undefined : eq(ticketPosts.internal, false),
              ),
            )
            .orderBy(asc(ticketPosts.id))
        : Promise.resolve([]),
      db
        .select()
        .from(supportFaq)
        .where(
          and(
            member ? undefined : publicQuestions,eq(supportFaq.published, true),
            inArray(supportFaq.scope, scopes),
          ),
        )
        .orderBy(desc(supportFaq.revision), desc(supportFaq.id)),
      db
        .select({ id: ticketPosts.id, ticket: ticketPosts.ticketId })
        .from(ticketPosts)
        .innerJoin(tickets, eq(tickets.id, ticketPosts.ticketId))
        .where(
          and(
            after === null ? undefined : sql`${ticketPosts.id}>${after}`,
            scope,
            eq(ticketPosts.internal, false),
            staff
              ? eq(ticketPosts.writer, "club")
              : eq(ticketPosts.writer, "organización"),
            staff
              ? or(isNull(tickets.assigned), eq(tickets.assigned, u.id))
              : undefined,
          ),
        )
        .orderBy(after === null ? desc(ticketPosts.id) : asc(ticketPosts.id))
        .limit(after === null ? 1 : 32),
      db
        .select({ n: sql<number>`count(*)::int` })
        .from(tickets)
        .where(
          and(
            scope,
            staff
              ? inArray(tickets.status, ["open", "assigned"])
              : sql`${tickets.status}<>'closed'`,
          ),
        ),
      selected?.matchId
        ? db
            .select({ id: matches.id, name: tournaments.name })
            .from(matches)
            .innerJoin(tournaments, eq(tournaments.id, matches.tournamentId))
            .where(
              and(
                eq(matches.id, selected.matchId),
                eq(matches.regAId, selected.regA ?? -1),
                eq(matches.regBId, selected.regB ?? -1),
              ),
            )
        : Promise.resolve([]),
      canReadEvidence && selected?.matchId
        ? db
            .select({ id: matchShots.id, caption: matchShots.caption })
            .from(matchShots)
            .innerJoin(matches, eq(matches.id, matchShots.matchId))
            .where(
              and(
                eq(matchShots.matchId, selected.matchId),
                eq(matchShots.regA, selected.regA ?? -1),
                eq(matchShots.regB, selected.regB ?? -1),
                eq(matchShots.regA, matches.regAId),
                eq(matchShots.regB, matches.regBId),
              ),
            )
            .limit(12)
        : Promise.resolve([]),
    ],
  );
  const seen = new Set<string>();
  const answers = faqs
    .sort((a, b) => scopes.indexOf(a.scope) - scopes.indexOf(b.scope))
    .filter((f) => {
      const key = f.question.toLocaleLowerCase();
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .map((f) => ({ id:f.id as number|null, question: f.question, answer: f.answer, source: f.source }));
  if (c)
    answers.unshift({
      id:null,
      question: "¿Cuándo cierra el check-in de este torneo?",
      answer:
        "Cierre: " +
        c.deadline.toLocaleString("es-ES", { timeZone: c.timezone }) +
        " (" +
        c.timezone +
        "). " +
        (c.phase === "checkin" && c.deadline > new Date()
          ? "El check-in está abierto."
          : "Consulta el estado de esta edición."),
      source: "/" + c.game + "/torneos/" + c.slug,
    });
  return {
    list: list.map((t) => ({
      id: t.id,
      subject: t.subject,
      status: t.status,
      urgent: t.urgent,
    })),
    selected: selected
      ? {
          id: selected.id,
          subject: selected.subject,
          category: selected.category,
          status: selected.status,
          assigned: selected.assigned,
          matchId: fixture?.id,
          fixture: fixture?.name,
          evidence,
          hasProof:!!(await db.select({id:ticketProofs.ticketId}).from(ticketProofs).where(eq(ticketProofs.ticketId,selected.id)).limit(1))[0],
          disputeId: selected.disputeId,
        }
      : null,
    posts,
    answers,
    events,
    count: count.n,
  };
}
const publicQuestions = sql`coalesce(${supportFaq.source},'') not like '/recompensas%' and coalesce(${supportFaq.source},'') not like '/cuenta/kekos%' and coalesce(${supportFaq.source},'') not like '/kekocoins%' and coalesce(${supportFaq.source},'') not like '/matchmaking%'`;
export async function guestHelp() {
  const rows = await getDb()
    .select({
      id:supportFaq.id,question: supportFaq.question,
      answer: supportFaq.answer,
      source: supportFaq.source,
    })
    .from(supportFaq)
    .where(and(publicQuestions,eq(supportFaq.scope, "global"), eq(supportFaq.published, true)))
    .orderBy(desc(supportFaq.id));
  return {
    list: [],
    posts: [],
    selected: null,
    count: 0,
    events: [],
    answers: rows,
  };
}
export type SupportFeed = Awaited<ReturnType<typeof supportFeed>>;
