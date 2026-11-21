import Link from "next/link";
import { and, eq, isNull, ne, sql } from "drizzle-orm";
import { notFound } from "next/navigation";
import { Shell } from "@/components/shell";
import { Container, SectionTitle, Card } from "@/components/ui";
import { Flash } from "@/components/flash";
import { getDb } from "@/db";
import { clubMembers, clubs, games, registrations, tournaments } from "@/db/schema";
import { requireUser } from "@/lib/guard";
import { fmtDateTime } from "@/lib/format";
import { registerAction } from "../../actions";

export const dynamic = "force-dynamic";

export default async function Inscribir({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ ok?: string; error?: string }> }) {
  const id = Number((await params).id);
  const sp = await searchParams;
  const u = await requireUser(`/cuenta/inscribir/${id}`);
  const db = getDb();
  const [t] = await db.select({ t: tournaments, g: games }).from(tournaments).innerJoin(games, eq(games.id, tournaments.gameId)).where(eq(tournaments.id, id));
  if (!t) notFound();
  const captainOf = u.player ? await db.select({ c: clubs }).from(clubMembers).innerJoin(clubs, eq(clubs.id, clubMembers.clubId))
    .where(and(eq(clubMembers.playerId, u.player.id), eq(clubMembers.gameId, t.t.gameId), eq(clubMembers.role, "captain"), isNull(clubMembers.leftAt))) : [];
  const [{ n }] = await db.select({ n: sql<number>`count(*)::int` }).from(registrations).where(and(eq(registrations.tournamentId, id), ne(registrations.status, "withdrawn")));
  const already = captainOf[0] ? (await db.select().from(registrations).where(and(eq(registrations.tournamentId, id), eq(registrations.clubId, captainOf[0].c.id))))[0] : null;
  return (
    <Shell game={t.g.slug}>
      <Container className="flex max-w-[720px] flex-col gap-6 py-14">
        <SectionTitle as="h1">Inscribir a mi club</SectionTitle>
        <Flash ok={sp.ok} error={sp.error} />
        <Card className="flex flex-col gap-3 p-6">
          <span className="text-sm text-muted">{t.g.name}</span>
          <h2 className="m-0 text-2xl font-extrabold uppercase">{t.t.name}</h2>
          <span className="text-muted">Empieza el {fmtDateTime(t.t.startsAt)} · inscripción hasta el {fmtDateTime(t.t.registrationClosesAt)} · {n} / {t.t.slots} plazas</span>
          {!captainOf.length && <p className="m-0 text-warn">Solo el capitán de un club de {t.g.name} puede inscribirlo.</p>}
          {already && <p className="m-0 text-brand">{captainOf[0].c.name} ya está inscrito.</p>}
          {captainOf[0] && !already && (
            <form action={registerAction} className="flex flex-col gap-3">
              <input type="hidden" name="tournamentId" value={id} /><input type="hidden" name="clubId" value={captainOf[0].c.id} />
              <p className="m-0">Inscribes a <strong>{captainOf[0].c.name}</strong>. La plantilla se congela al cerrar la inscripción con los jugadores activos del club en ese momento.</p>
              <button className="min-h-12 self-start rounded-lg bg-[var(--accent)] px-6 font-extrabold text-bg">Confirmar inscripción</button>
            </form>
          )}
        </Card>
        <Link href={`/${t.g.slug}/torneos/${t.t.slug}`} className="link">Ver el torneo</Link>
      </Container>
    </Shell>
  );
}
