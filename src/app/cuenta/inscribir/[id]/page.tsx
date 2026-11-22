import {currentAgreement} from "@/lib/club-agreement";
import Link from "next/link";
import { and, eq, isNull, ne, sql } from "drizzle-orm";
import { notFound } from "next/navigation";
import { Shell } from "@/components/shell";
import { Container, SectionTitle, Card } from "@/components/ui";
import { Flash } from "@/components/flash";
import { getDb } from "@/db";
import { clubMembers, clubs, games, players, registrations, tournaments } from "@/db/schema";
import { requireMember } from "@/lib/guard";
import { fmtDateTime } from "@/lib/format";
import { registerAction } from "../../actions";
import { rosterIdentity } from "@/lib/player-identity";

export const dynamic = "force-dynamic";

export default async function Inscribir({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ ok?: string; error?: string }> }) {
  const id = Number((await params).id);
  const sp = await searchParams;
  const u = await requireMember(`/cuenta/inscribir/${id}`);
  const db = getDb();
  const [t] = await db.select({ t: tournaments, g: games }).from(tournaments).innerJoin(games, eq(games.id, tournaments.gameId)).where(eq(tournaments.id, id));
  if (!t) notFound();
  const captainOf = u.player ? await db.select({ c: clubs }).from(clubMembers).innerJoin(clubs, eq(clubs.id, clubMembers.clubId))
    .where(and(eq(clubMembers.playerId, u.player.id), eq(clubMembers.gameId, t.t.gameId), eq(clubMembers.role, "captain"), isNull(clubMembers.leftAt))) : [];
  const [{ n }] = await db.select({ n: sql<number>`count(*)::int` }).from(registrations).where(and(eq(registrations.tournamentId, id), ne(registrations.status, "withdrawn")));
  const roster=captainOf[0]?await db.select({p:players}).from(clubMembers).innerJoin(players,eq(players.id,clubMembers.playerId)).where(and(eq(clubMembers.clubId,captainOf[0].c.id),eq(clubMembers.gameId,t.t.gameId),isNull(clubMembers.leftAt))):[];
  const already = captainOf[0] ? (await db.select().from(registrations).where(and(eq(registrations.tournamentId, id), eq(registrations.clubId, captainOf[0].c.id))))[0] : null;
  const pending=(await rosterIdentity(db,t.g.slug,roster.map(r=>r.p.id))).filter(p=>p.missing.length);
  const needsAgreement=captainOf[0]?.c.admission==="approved" && already?.status!=="registered" && !await currentAgreement(db,captainOf[0].c.id);
  return (
    <Shell game={t.g.slug}>
      <Container className="flex max-w-[720px] flex-col gap-6 py-14">
        <SectionTitle as="h1">Inscribir a mi club</SectionTitle>
        <Flash ok={sp.ok} error={sp.error} />
        <Card className="flex flex-col gap-3 p-6">
          <span className="text-sm text-muted">{t.g.name}</span>
          <h2 className="m-0 text-2xl font-extrabold uppercase">{t.t.name}</h2>
          <span className="text-muted">Empieza el {fmtDateTime(t.t.startsAt)} · inscripción hasta el {fmtDateTime(t.t.registrationClosesAt)} · {n} / {t.t.slots} plazas</span>
          {!captainOf.length && <p className="m-0">Necesitas un equipo de {t.g.name}. <Link className="link" href="/equipo">Crear club o aceptar invitación</Link></p>}
          {already?.status==="registered" && <p className="m-0 text-brand">{captainOf[0].c.name} ya está inscrito.</p>}
          {captainOf[0] && captainOf[0].c.admission!=="approved" && !already && <p>El club necesita admisión previa. <Link className="link" href="/equipo">Consultar o enviar solicitud</Link></p>}
          {needsAgreement && <p>Antes de inscribir al equipo, la capitanía debe aceptar la normativa general. <Link className="link" href={"/clubes/"+captainOf[0].c.slug+"?inscripcion="+id+"#normativa-del-club"}>Firmar en la ficha del club ↗</Link></p>}
          {!needsAgreement && captainOf[0] && (captainOf[0].c.admission==="approved" || already?.status==="registered") && t.t.status==="registration" && (
            <form action={registerAction} className="flex flex-col gap-3">
              <input type="hidden" name="tournamentId" value={id} /><input type="hidden" name="clubId" value={captainOf[0].c.id} />
              {pending.length>0 && <div className="op-card"><h3>Cuentas pendientes</h3><p>Cada jugador puede completarlas desde su perfil, en Cuentas conectadas.</p>
                <ul>{pending.map(p=><li key={p.id}>{p.nick} · {p.missing.join(" y ")}</li>)}</ul></div>}
              <p className="m-0">Inscribes a <strong>{captainOf[0].c.name}</strong>. Marca a los cinco titulares. Puedes convocar hasta {t.t.benchLimit} suplentes del mismo juego. {t.g.slug==="counter-strike-2" && "El coach se elige aparte en la hoja de cada partido y no ocupa plaza de jugador."}</p>
              <input type="hidden" name="edit" value={already?"1":"0"}/><fieldset><legend>Elige cinco titulares</legend>{roster.map(({p},i)=><label key={p.id} className="inline-flex gap-2 p-2"><input type="checkbox" className="accent-[var(--accent)]" name="starter" value={p.id} defaultChecked={already?.starterIds?.includes(p.id)??(i<5)}/>{p.nick}</label>)}</fieldset><fieldset><legend>Suplentes · hasta {t.t.benchLimit}</legend>{roster.map(({p})=><label key={p.id} className="inline-flex gap-2 p-2"><input type="checkbox" name="bench" value={p.id} defaultChecked={already?.benchIds?.includes(p.id)??false}/>{p.nick}</label>)}</fieldset>
              <button className="min-h-12 self-start rounded-lg bg-brand px-6 font-extrabold text-on-brand hover:bg-brand-soft">{already?.status==="registered"?"Actualizar titulares":"Confirmar inscripción"}</button>
            </form>
          )}
        </Card>
        <Link href={`/${t.g.slug}/torneos/${t.t.slug}`} className="link">Ver el torneo</Link>
      </Container>
    </Shell>
  );
}
