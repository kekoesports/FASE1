import {isCreatorDemo} from "@/lib/creator-demo";
import { channelProof } from "@/lib/creator-verification";
import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { clubs, creatorProfiles, users } from "@/db/schema";
import { requirePermission } from "@/lib/guard";
import { Flash } from "@/components/flash";
import { review, partnerStatus } from "@/app/comunidad/actions";
export default async function Solicitudes({
  searchParams,
}: {
  searchParams: Promise<{ ok?: string; error?: string }>;
}) {
  await requirePermission("users.manage");
  const db = getDb();
  const [clubRows, creators, approved] = await Promise.all([
    db.select().from(clubs).where(eq(clubs.admission, "pending")),
    db
      .select({ p: creatorProfiles, email: users.email })
      .from(creatorProfiles)
      .innerJoin(users, eq(users.id, creatorProfiles.userId))
      .where(eq(creatorProfiles.status, "pending")),
    db.select().from(clubs).where(eq(clubs.admission, "approved")),
  ]);
  const entries = [
    ...clubRows.map((c) => ({
      id: c.id,
      kind: "club",
      name: c.name,
      body: c.application,
      url: "",
      followers: null,
    })),
    ...creators.map(({ p, email }) => ({
      id: p.userId,
      kind: "creator",
      name: email,
      body: p.proposal,
      url: p.channel,
      followers: p.followers,
    })),
  ];
  return (
    <>
      <h1 className="display-title">Solicitudes y partners</h1>
      <Flash {...await searchParams} />
      <p className="text-muted">
        Para verificar un canal, contrasta la audiencia pública y confirma la
        titularidad con su responsable antes de aprobar.
      </p>
      <h2>Solicitudes pendientes ({entries.length})</h2>
      {entries.map((e) => (
        <form className="op-card" action={review} key={e.kind + e.id}>
          <input type="hidden" name="kind" value={e.kind} />
          <input type="hidden" name="id" value={e.id} />
          <small>{e.kind === "club" ? "Club" : "Canal de creador"}</small>
          <h3>{e.name}</h3>
          <p>{e.body}</p>
          {e.url && (
            <p>
              <a
                className="link"
                href={isCreatorDemo() ? ({"https://pulso.example.test":"/demo/canal","https://bruma.example.test":"/demo/canal?perfil=bruma"} as Record<string,string>)[e.url] ?? e.url : e.url}
                target="_blank"
                rel="noopener noreferrer"
              >
                Revisar canal
              </a>{" "}
              · {e.followers?.toLocaleString("es-ES")} seguidores declarados
            </p>
          )}
          {e.kind === "creator" && (
            <label>
              <input type="checkbox" name="ownership" /> He comprobado el código{" "}
              <code>{channelProof(e.id, e.url)}</code> en el canal público
            </label>
          )}
          {e.kind === "club" && (
            <label>
              <input type="checkbox" name="partner" /> Destacar como partner
            </label>
          )}
          <div className="op-row">
            <button className="cta" name="decision" value="approved">
              Aprobar
            </button>
            <button name="decision" value="rejected">
              Rechazar
            </button>
          </div>
        </form>
      ))}
      <h2>Clubes admitidos</h2>
      {approved.map((c) => (
        <form action={partnerStatus} className="op-row" key={c.id}>
          <input type="hidden" name="id" value={c.id} />
          <strong>{c.name}</strong>
          <label>
            <input type="checkbox" name="partner" defaultChecked={c.partner} />{" "}
            Partner
          </label>
          <button className="link">Guardar distintivo</button>
        </form>
      ))}
    </>
  );
}

export const metadata={title:"Solicitudes · Panel"};
