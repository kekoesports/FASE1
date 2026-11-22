import { asc, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { games, seasons } from "@/db/schema";
import { Flash } from "@/components/flash";
import { Card } from "@/components/ui";
import { computeStandings } from "@/lib/competition";
import { publishedStandings } from "@/lib/queries";
import { fmtDateTime } from "@/lib/format";
import { currentUser } from "@/lib/auth";
import { can } from "@/lib/permissions";
import { closeSeasonAction } from "../actions";
import { publish, seasonChampion } from "../actions";

export default async function AdminClasificacion({ searchParams }: { searchParams: Promise<{ ok?: string; error?: string }> }) {
  const sp = await searchParams;
  const u = await currentUser();
  const rows = await getDb().select({ s: seasons, g: games }).from(seasons).innerJoin(games, eq(games.id, seasons.gameId)).orderBy(asc(games.sort));
  const data = await Promise.all(rows.map(async (r) => ({ ...r, pub: await publishedStandings(r.s.id), calc: await computeStandings(getDb(), r.s.id) })));
  return (
    <>
      <h1 className="m-0 text-4xl font-extrabold uppercase">Clasificación y trofeos</h1>
      <Flash ok={sp.ok} error={sp.error} />
      <p className="m-0 max-w-[70ch] text-muted">El público ve la última versión publicada. Publica cuando los resultados del torneo sean oficiales.</p>
      {data.map(({ s, g, pub, calc }) => {
        const changed = JSON.stringify(calc.map((r) => [r.clubId, r.total, r.position])) !== JSON.stringify((pub?.data ?? []).map((r) => [r.clubId, r.total, r.position]));
        return (
          <Card key={s.id} className="flex flex-col gap-3 p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-col"><span className="text-lg font-semibold">{g.name} · {s.name}</span>
                <span className="text-sm text-muted">{pub ? `Publicada: versión n.º ${pub.version}, ${fmtDateTime(pub.publishedAt)}` : "Sin publicar"} · {changed ? "hay cambios sin publicar" : "al día"}</span></div>
              <div className="flex flex-wrap gap-2">
                {can(u?.role, "standings.publish") && <form action={publish}><input type="hidden" name="seasonId" value={s.id} /><button disabled={!changed} className="min-h-11 rounded-lg bg-brand px-4 font-semibold text-on-brand disabled:opacity-40">Publicar versión {(pub?.version ?? 0) + 1}</button></form>}
                {!s.closedAt && can(u?.role,"trophies.manage") && <form action={closeSeasonAction}><input type="hidden" name="seasonId" value={s.id}/><button className="cta secondary">Cerrar temporada y publicar final</button></form>}
                {s.closedAt && can(u?.role, "trophies.manage") && <form action={seasonChampion}><input type="hidden" name="seasonId" value={s.id} /><button className="min-h-11 rounded-lg border border-gold px-4 font-semibold text-gold">Conceder trofeo de temporada</button></form>}
              </div>
            </div>
            <ol className="m-0 grid list-none gap-x-8 p-0 text-sm [grid-template-columns:repeat(auto-fit,minmax(220px,1fr))]">
              {calc.slice(0, 8).map((r) => <li key={r.clubId} className="flex justify-between border-t border-line py-2"><span>{r.position}{r.shared ? "=" : ""}. {r.clubName}</span><span className="tnum font-mono">{r.total}</span></li>)}
            </ol>
          </Card>
        );
      })}
    </>
  );
}

export const metadata={title:"Clasificación y trofeos · Panel"};
