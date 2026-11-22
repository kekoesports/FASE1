import { and, desc, eq, inArray, sql } from "drizzle-orm";
import { getDb } from "@/db";
import {
  auditLog,
  clubs,
  creatorProfiles,
  tournamentReferees,
  tournaments,
  users,
} from "@/db/schema";
import { back, requirePermission } from "@/lib/guard";
import { Flash } from "@/components/flash";
const path = "/admin/accesos";

async function change(form: FormData) {
  "use server";
  const admin = await requirePermission("users.manage");
  const op = String(form.get("op")),
    id = Number(form.get("id")),
    tournament = Number(form.get("tournament"));
  if (!Number.isSafeInteger(id) || id < 1)
    back(path, "error", "Selecciona un miembro válido.");
  const changed = await getDb().transaction(async (tx) => {
    if (op === "assign" || op === "remove") {
      if (!Number.isSafeInteger(tournament) || tournament < 1) return false;
      const [creator] = await tx
        .select()
        .from(creatorProfiles)
        .where(
          and(
            eq(creatorProfiles.userId, id),
            eq(creatorProfiles.status, "approved"),
          ),
        )
        .for("update");
      if (!creator) return false;
      const [cup] = await tx
        .select({ id: tournaments.id })
        .from(tournaments)
        .where(eq(tournaments.id, tournament));
      if (!cup) return false;
      const rows =
        op === "assign"
          ? await tx
              .insert(tournamentReferees)
              .values({ userId: id, tournamentId: tournament })
              .onConflictDoNothing()
              .returning()
          : await tx
              .delete(tournamentReferees)
              .where(
                and(
                  eq(tournamentReferees.userId, id),
                  eq(tournamentReferees.tournamentId, tournament),
                ),
              )
              .returning();
      if (!rows.length) return false;
      await tx
        .insert(auditLog)
        .values({
          entity: "tournament",
          entityId: tournament,
          actorId: admin.id,
          action: "referee_" + op,
          data: { userId: id },
        });
    } else {
      const kind = form.get("kind"),
        prior = op === "revoke" ? "approved" : "revoked",
        next = op === "revoke" ? "revoked" : "approved";
      if (!["revoke", "restore"].includes(op)) return false;
      const rows =
        kind === "club"
          ? await tx
              .update(clubs)
              .set({
                admission: next,
                ...(op === "revoke" ? { partner: false } : {}),
              })
              .where(and(eq(clubs.id, id), eq(clubs.admission, prior)))
              .returning({ id: clubs.id })
          : kind === "creator"
            ? await tx
                .update(creatorProfiles)
                .set({ status: next })
                .where(
                  and(
                    eq(creatorProfiles.userId, id),
                    eq(creatorProfiles.status, prior),
                  ),
                )
                .returning({ id: creatorProfiles.userId })
            : [];
      if (!rows.length) return false;
      if (kind === "creator" && op === "revoke")
        await tx.execute(
          sql`delete from tournament_referees where user_id=${id}`,
        );
      await tx
        .insert(auditLog)
        .values({
          actorId: admin.id,
          entity: String(kind),
          entityId: id,
          action: "membership_" + op,
        });
    }
    return true;
  });
  back(
    path,
    changed ? "ok" : "error",
    changed
      ? "Permisos actualizados."
      : "La asignación ya ha cambiado o no está disponible.",
  );
}
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ ok?: string; error?: string }>;
}) {
  await requirePermission("users.manage");
  const db = getDb(),
    statuses = ["approved", "revoked"];
  const [teams, channels, cups, assigned, history] = await Promise.all([
    db
      .select({ id: clubs.id, name: clubs.name, status: clubs.admission })
      .from(clubs)
      .where(inArray(clubs.admission, statuses))
      .orderBy(clubs.name),
    db
      .select({
        id: creatorProfiles.userId,
        name: creatorProfiles.channel,
        status: creatorProfiles.status,
      })
      .from(creatorProfiles)
      .where(inArray(creatorProfiles.status, statuses))
      .orderBy(creatorProfiles.channel),
    db
      .select({ id: tournaments.id, name: tournaments.name })
      .from(tournaments)
      .orderBy(desc(tournaments.id)),
    db
      .select({
        id: sql<number>`r.user_id`,
        tournament: sql<number>`r.tournament_id`,
        name: sql<string>`t.name`,
        channel: sql<string>`cp.channel`,
      })
      .from(
        sql`tournament_referees r join tournaments t on t.id=r.tournament_id join creator_profiles cp on cp.user_id=r.user_id`,
      ),
    db
      .select({ a: auditLog, email: users.email })
      .from(auditLog)
      .leftJoin(users, eq(users.id, auditLog.actorId))
      .where(
        inArray(auditLog.action, [
          "referee_assign",
          "referee_remove",
          "membership_revoke",
          "membership_restore",
          "match_coach_changed",
          "member_left",
          "application_approved",
          "application_rejected",
        ]),
      )
      .orderBy(desc(auditLog.id))
      .limit(40),
  ]);
  return (
    <>
      <h1>Acceso de miembros</h1>
      <Flash {...await searchParams} />
      <section className="op-card">
        <h2>Arbitraje por torneo</h2>
        <p>
          Un creador verificado asignado puede consultar el chat y las pruebas
          del torneo. Organización conserva la firma del acta.
        </p>
        <form action={change} className="op-row">
          <input type="hidden" name="op" value="assign" />
          <label>
            Canal verificado
            <select required name="id">
              {channels
                .filter((c) => c.status === "approved")
                .map((c) => (
                  <option value={c.id} key={c.id}>
                    {c.name}
                  </option>
                ))}
            </select>
          </label>
          <label>
            Torneo
            <select required name="tournament">
              {cups.map((t) => (
                <option value={t.id} key={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
          </label>
          <button className="cta">Asignar arbitraje</button>
        </form>
        {assigned.map((r) => (
          <form
            className="op-row"
            key={r.id + "-" + r.tournament}
            action={change}
          >
            <input type="hidden" name="id" value={r.id} />
            <input type="hidden" name="tournament" value={r.tournament} />
            {r.channel} · {r.name}
            <button name="op" value="remove">
              Retirar arbitraje
            </button>
          </form>
        ))}
      </section>
      {[
        { title: "Clubes", kind: "club", rows: teams },
        { title: "Canales", kind: "creator", rows: channels },
      ].map((g) => (
        <details className="op-card" key={g.kind}>
          <summary>
            {g.title} · {g.rows.length}
          </summary>
          {g.rows.map((r) => (
            <form className="op-row" action={change} key={r.id}>
              <input type="hidden" name="id" value={r.id} />
              <input type="hidden" name="kind" value={g.kind} />
              <b>{r.name}</b>
              {r.status === "approved" ? "Admitido" : "Acceso retirado"}
              <button
                name="op"
                value={r.status === "approved" ? "revoke" : "restore"}
              >
                {r.status === "approved"
                  ? "Retirar acceso"
                  : "Restaurar acceso"}
              </button>
            </form>
          ))}
        </details>
      ))}
      <section className="op-card">
        <h2>Últimos cambios de permisos</h2>
        {history.map(({ a, email }) => (
          <p key={a.id}>
            {a.createdAt.toLocaleString("es-ES", { timeZone: "Europe/Madrid" })}{" "}
            · {email ?? "Sistema"} ·{" "}
            {
              (
                {
                  referee_assign: "Asignación de arbitraje",
                  referee_remove: "Retirada de arbitraje",
                  membership_revoke: "Retirada de acceso",
                  membership_restore: "Restauración de acceso",
                  match_coach_changed: "Cambio de coach",
                  member_left:"Baja en plantilla", application_approved: "Solicitud aprobada",
                  application_rejected: "Solicitud rechazada",
                } as Record<string, string>
              )[a.action]
            }{" "}
            · {a.entity} #{a.entityId}
          </p>
        ))}
      </section>
    </>
  );
}

export const metadata={title:"Accesos · Panel"};
