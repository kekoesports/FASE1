import Link from "next/link";
import { eq, inArray } from "drizzle-orm";
import { getDb } from "@/db";
import { disputes, matches, tournaments } from "@/db/schema";
import { requireUser } from "@/lib/guard";
import { admitted } from "@/lib/membership";
import { playerRooms } from "@/lib/match-chat";
import { playerNotifications } from "@/lib/queries";
import { balance } from "@/lib/kekos";
import { Shell } from "@/components/shell";
import { Container } from "@/components/ui";
import { Flash } from "@/components/flash";

export const dynamic="force-dynamic";
export const metadata={title:"Mi cuenta"};

export default async function Cuenta({searchParams}:{searchParams:Promise<{ok?:string;error?:string}>}) {
  const u=await requireUser();
  const db=getDb(),p=u.player;
  const [member,rooms,notes,wallet]=await Promise.all([
    admitted(db,u.id),p?playerRooms(db,p.id):[],p?playerNotifications(p.id):[],
    p?balance(db,{kind:"player",id:p.id}):null,
  ]);
  const ids=rooms.filter(r=>r.ownReg!==null).map(r=>r.id);
  const cases=ids.length?await db.select({d:disputes,t:tournaments.name}).from(disputes).innerJoin(matches,eq(matches.id,disputes.matchId)).innerJoin(tournaments,eq(tournaments.id,matches.tournamentId)).where(inArray(matches.id,ids)):[];
  return <Shell><Container className="landing-wrap">
    <Flash {...await searchParams}/>
    <header className="account-heading"><div><p className="overline">Área privada</p><h1>Mi cuenta</h1><p>{u.email}</p></div>
      <Link className="link" href="/contacto?tipo=derechos">Cambiar mis datos o solicitar la baja</Link>
      <form action="/salir" method="post"><button className="cta secondary">Salir</button></form></header>
    {p&&<section id="avisos" className="hub-panel"><h2>Avisos de competición</h2>
      {notes.length?<ul className="account-notes">{notes.map(n=><li key={n.id}><strong>{n.title}</strong><span>{n.body}</span>
        {n.kind==="dispute_resolved"&&<Link className="link" href={"/partidos/"+Number(n.dedupeKey.split(":")[1])}>Ver partido y acta ↗</Link>}
        {n.kind==="checkin_open"&&<Link className="link" href={"/equipo#inscripcion-"+n.dedupeKey.split(":").at(-1)}>Ver convocatoria ↗</Link>}
        {["match_started","result_proposed","veto_turn"].includes(n.kind)&&<Link className="link" href={"/partidos/"+n.dedupeKey.split(":")[1]}>Abrir partido ↗</Link>}
      </li>)}</ul>:<p>Sin avisos pendientes.</p>}</section>}
    <div className="account-links">
      {p&&<><Link href={"/jugadores/"+encodeURIComponent(p.nick)}><small>Mi ficha de jugador</small><strong>{p.nick} ↗</strong><span>Partidos, club y palmarés</span></Link>
      <Link href="/cuenta/conexiones"><small>Identidad competitiva</small><strong>Cuentas conectadas ↗</strong><span>Steam, Riot ID y X</span></Link></>}
      {member && wallet&&<Link href="/cuenta/kekos"><small>Recompensas</small><strong>{wallet.available} kekos ↗</strong><span>Consultar movimientos y canjes</span></Link>}
      <Link href="/equipo"><small>Clubes</small><strong>Mi equipo ↗</strong><span>Plantillas, invitaciones e inscripciones</span></Link>
      {!p&&<Link href="/creadores"><small>Creadores</small><strong>Mi canal ↗</strong><span>Verificación y torneos de comunidad</span></Link>}
    </div>
    {rooms.length>0&&<details className="op-card"><summary>Mis salas y actas</summary><ul className="room-index">{rooms.map(r=><li key={r.id}><Link href={"/partidos/"+r.id}><span><b>{r.a} vs {r.b}</b><small>{r.tournament} · Ronda {r.round}</small></span>Ver encuentro ↗</Link></li>)}</ul></details>}
    {cases.length>0&&<section className="op-card"><h2>Reclamaciones de mi equipo</h2>{cases.map(({d,t})=><article key={d.id}><Link className="link" href={"/partidos/"+d.matchId}>{t} · {d.status==="open"?"En revisión":"Resuelta"} ↗</Link><p>{d.reason}</p>{d.evidence.map((e,i)=><p key={i}>{e}</p>)}{d.resolution&&<p>{d.resolution}</p>}</article>)}</section>}
  </Container></Shell>;
}
