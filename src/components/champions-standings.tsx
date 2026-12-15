import {championsLayout} from "@/lib/champions-format";
import { championsTable, orderedSeeds } from "@/lib/champions";
import type { registrations, clubs, matches } from "@/db/schema";
import { ClubBadge } from "./ui";
import "./champions.css";
type Entry={r:typeof registrations.$inferSelect;c:typeof clubs.$inferSelect};
export function ChampionsStandings({regs,rows,cs2,slots}:{slots:number;cs2:boolean;regs:Entry[];rows:(typeof matches.$inferSelect)[]}){
 const seeds=orderedSeeds(regs.filter(e=>e.r.status==="checked_in").map(e=>e.r));
 const {direct,qualified,leagueMatches,weeks}=championsLayout(slots);
 const official=rows.filter(m=>m.stage==="league"&&m.officialAt).length;
 const table=championsTable(rows,seeds);
 return <div className="champ-table" id="clasificacion"><p className="overline">Fase liga · {official} / {leagueMatches} series oficiales</p>
 <h3>Clasificación Champions</h3><p>Desempates por victorias de los rivales{cs2?", diferencia de rondas":""} y semilla inicial.</p>
 <div className="champ-scroll"><table><thead><tr>{["Puesto","Club","V","D","Victorias rivales",...(cs2?["Dif. rondas"]:[]),"Zona"].map(h=><th key={h}>{h}</th>)}</tr></thead>
 <tbody>{table.map((team,i)=>{const club=regs.find(e=>e.r.id===team.reg)!.c;return <tr key={team.reg}><td>{i+1}</td><td><span className="champ-name"><ClubBadge size={24} slug={club.slug} tag={club.tag}/>{club.name}</span></td><td>{team.wins}</td><td>{team.losses}</td><td>{team.strength}</td>{cs2&&<td>{team.diff>0?"+":""}{team.diff}</td>}<td>{i<direct?(slots===40?"Octavos":"Cuartos"):i<qualified?"Repesca":"Eliminación"}</td></tr>})}</tbody></table></div>
 <nav className="arena-actions"><a className="link" href="#ronda-5">Repesca ↓</a><a className="link" href="#ronda-6">{slots===40?"Octavos":"Cuartos"} ↓</a><a className="link" href={"#ronda-"+weeks}>Final ↓</a></nav></div>;
}
