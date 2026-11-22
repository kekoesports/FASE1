import Link from "next/link";
import { eq } from "drizzle-orm";
import { Shell } from "@/components/shell";
import { Container } from "@/components/ui";
import { Flash } from "@/components/flash";
import { requireUser } from "@/lib/guard";
import { getDb } from "@/db";
import { gameLinks, socialClaims } from "@/db/schema";
import { ready, statsReady } from "@/lib/game-accounts";
import { connect, disconnect, sync, changeVisibility, claimSocial, removeSocial } from "./actions";
export default async function Connections({
  searchParams,
}: {
  searchParams: Promise<{ ok?: string; error?: string }>;
}) {
  const u = await requireUser("/cuenta/conexiones");
  const links = u.player
    ? await getDb()
        .select()
        .from(gameLinks)
        .where(eq(gameLinks.playerId, u.player.id))
    : [];
  const [claim]=u.player?await getDb().select().from(socialClaims).where(eq(socialClaims.playerId,u.player.id)):[];
  const twitter=links.find(l=>l.provider==="twitter");
  function visibility(l:typeof links[number]) {
    if(u.player?.isMinor)return null;
    return <form action={changeVisibility}><input type="hidden" name="provider" value={l.provider}/>
      <input type="hidden" name="visible" value={l.publicLabel?"no":"yes"}/>
      <button className="link">{l.publicLabel?"Ocultar identificador público":"Mostrar identificador en mi perfil público"}</button></form>;
  }
  return (
    <Shell>
      <Container className="landing-wrap">
        <Link className="link" href="/cuenta">
          ← Mi cuenta
        </Link>
        <h1 className="display-title">Cuentas de juego</h1>
        <p>
          Para competir en VALORANT o LoL necesitas Riot ID y X. En CS2 necesitas Steam y X.
          Los identificadores vinculados aparecen en el perfil adulto. Puedes ocultarlos aquí. Tus estadísticas importadas son privadas.
        </p>
        <Flash {...await searchParams} />
        <div className="op-grid">
          {(["steam", "riot"] as const).map((provider) => {
            const l = links.find((x) => x.provider === provider),
              name = provider === "steam" ? "Steam" : "Riot Games";
            return (
              <section key={provider} className="op-card">
                <small>
                  {provider === "steam"
                    ? "Counter-Strike 2"
                    : "VALORANT · League of Legends"}
                </small>
                <h2>{name}</h2>
                {l ? (
                  <>
                    <p>{l.subject.startsWith("demo:")?"Cuenta de ejemplo":"Cuenta verificada"} · {l.label}</p>
                    {visibility(l)}
                    {l.totals && (
                      <>
                        <p>
                          {provider === "riot"
                            ? "Última partida disponible"
                            : "Totales disponibles del perfil"}{" "}
                          · {l.syncedAt?.toLocaleDateString("es-ES")}
                        </p>
                        <ul>
                          {l.totals.map((t) => (
                            <li key={t.label}>
                              {t.label} · {t.value}
                            </li>
                          ))}
                        </ul>
                      </>
                    )}
                    <form action={sync}>
                      <input type="hidden" name="provider" value={provider} />
                      <button
                        disabled={!statsReady(provider)}
                        className="cta disabled:opacity-50"
                      >
                        Actualizar estadísticas
                      </button>
                    </form>
                    {!statsReady(provider) && (
                      <p>
                        Sincronización pendiente de configuración de la API.
                      </p>
                    )}
                    <form action={disconnect}>
                      <input type="hidden" name="provider" value={provider} />
                      <button className="link">Desvincular cuenta</button>
                    </form>
                  </>
                ) : !u.player ? (
                  <p>Necesitas una ficha activa de jugador.</p>
                ) : ready(provider) ? (
                  <form action={connect} className="grid gap-4">
                    <input type="hidden" name="provider" value={provider} />
                    <label>
                      <input name="consent" type="checkbox" required /> Autorizo
                      a FASE1 a guardar mi identificador y consultar mis
                      estadísticas. En perfiles adultos se mostrará mi identificador públicamente.
                    </label>
                    <button className="cta">Vincular con {name} ↗</button>
                  </form>
                ) : (
                  <p>Vinculación pendiente de activar Riot Sign On en FASE1.</p>
                )}
              </section>
            );
          })}
          {u.player && <section className="op-card"><small>Todos los circuitos</small><h2>X / Twitter</h2>
            {twitter && <><p>{twitter.subject.startsWith("demo:")?"Cuenta de ejemplo":"Cuenta verificada"} · {twitter.label}</p>{visibility(twitter)}</>}
            {claim && <p>Verificación pendiente para @{claim.handle}. Publica <code>{claim.challenge}</code> en tu biografía hasta que organización la revise.</p>}
            <form action={claimSocial} className="op-form"><label>Usuario de X<input name="handle" placeholder="@usuario" required pattern="@?[A-Za-z0-9_]{1,15}"/></label>
              <label><input name="consent" type="checkbox" required/> Autorizo la comprobación de mi cuenta y la publicación de mi alias en mi perfil adulto.</label>
              <button className="cta">Solicitar verificación</button></form>
            {(claim||twitter)&&<form action={removeSocial}><button className="link">Retirar vinculación de X</button></form>}
          </section>}
        </div>
      </Container>
    </Shell>
  );
}
