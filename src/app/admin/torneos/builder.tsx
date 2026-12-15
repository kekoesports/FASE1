"use client";
import {useState} from "react";
import {newTournament} from "./actions";
import { TournamentCapacity } from "@/components/tournament-capacity";
import {PrizeFields} from "@/components/edition-prizes";
import { AdminPreview } from "@/components/admin-preview";
type Game={id:number;short:string;name:string;slug:string};
export function TournamentBuilder({gs,ss,initial}:{gs:Game[];ss:{id:number;name:string;gameId:number}[];initial:number}){
 const [gameId,setGameId]=useState(initial),[season,setSeason]=useState("");
 return (<form id="nuevo-torneo" className="op-form edition-builder" action={newTournament}>
          <div className="builder-fields"><h2>Nuevo torneo</h2><fieldset><legend>Datos de la edición</legend>
          <label>
            Nombre del torneo
            <input name="name" required maxLength={100} />
          </label>
          <label>
            Juego
            <select name="gameId" value={gameId} onChange={e=>{setGameId(Number(e.target.value));setSeason("");}}>
              {gs.map((g) => (
                <option value={g.id} key={g.id}>
                  {g.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            Temporada
            <select name="seasonId" value={season} onChange={e=>setSeason(e.target.value)}>
              <option value="">Crear temporada</option>
              {ss.filter(s=>s.gameId===gameId).map((s) => (
                <option key={s.id} value={s.id}>
                  {gs.find((g) => g.id === s.gameId)?.short} · {s.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            Nombre de la nueva temporada
            <input name="seasonName" disabled={!!season} required={!season} />
          </label>
          </fieldset><fieldset><legend>Formato y convocatoria</legend><TournamentCapacity/>
          <label><input type="checkbox" name="confirmFive" defaultChecked/> Exigir alineación antes del inicio</label>
          <label>
            Serie
            <select name="bestOf" defaultValue="3">
              {[1, 3, 5].map((n) => (
                <option key={n} value={n}>
                  Al mejor de {n}
                </option>
              ))}
            </select>
          </label>
          </fieldset><fieldset><legend>Calendario</legend><label>
            Cierre de inscripción (UTC)
            <input type="datetime-local" name="close" required />
          </label>
          <label>
            Cierre de check-in (UTC)
            <input type="datetime-local" name="checkin" required />
          </label>
          <label>
            Inicio del torneo (UTC)
            <input type="datetime-local" name="start" required />
          </label>
          <label>
            Zona del torneo
            <input name="zone" defaultValue="Europe/Madrid" required />
          </label>
          </fieldset><fieldset><legend>Bases y premios</legend><label className="full">
            Reglamento de esta edición
            <textarea name="rules" required maxLength={10000} />
          </label>
          <PrizeFields/>
          </fieldset>
          </div><aside className="builder-proof"><AdminPreview kind="event" featuredGame={gs.find(g=>g.id===gameId)?.slug} /></aside><button className="cta builder-submit">Crear y abrir inscripción</button>
        </form>);
}
