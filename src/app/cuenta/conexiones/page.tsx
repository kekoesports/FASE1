import Link from "next/link";
import { eq } from "drizzle-orm";
import { Shell } from "@/components/shell";
import { Container } from "@/components/ui";
import { Flash } from "@/components/flash";
import { requireUser } from "@/lib/guard";
import { getDb } from "@/db";
import { gameLinks } from "@/db/schema";
import { ready, statsReady } from "@/lib/game-accounts";
import { connect, disconnect, sync } from "./actions";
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
  return (
    <Shell>
      <Container className="landing-wrap">
        <Link className="link" href="/cuenta">
          ← Mi cuenta
        </Link>
        <h1 className="display-title">Cuentas de juego</h1>
        <p>
          Vincula tu identidad y consulta tus estadísticas en privado. Los
          resultados oficiales de FASE1 se validan en el acta del partido.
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
                    : "VALORANT · Europa"}
                </small>
                <h2>{name}</h2>
                {l ? (
                  <>
                    <p>Cuenta verificada · {l.label}</p>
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
                      estadísticas para esta vista privada.
                    </label>
                    <button className="cta">Vincular con {name} ↗</button>
                  </form>
                ) : (
                  <p>Vinculación pendiente de activar Riot Sign On en FASE1.</p>
                )}
              </section>
            );
          })}
        </div>
      </Container>
    </Shell>
  );
}
