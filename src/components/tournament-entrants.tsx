"use client";
import Link from "next/link";
import { useState } from "react";
import { Search } from "lucide-react";
import { ClubBadge } from "./ui";
type Entry = {
  id: number;
  name: string;
  slug: string;
  tag: string;
  status: string;
  placement: string;
};
const labels: Record<string, string> = {
  checked_in: "Check-in hecho",
  no_show: "No presentado",
  early_closed: "Sin check-in (cierre anticipado)",
  registered: "Inscrito",
};
export function TournamentEntrants({ teams }: { teams: Entry[] }) {
  const [search, setSearch] = useState(""),
    [filter, setFilter] = useState("");
  const fold = (v: string) =>
    v
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase();
  const visible = teams.filter(
    (t) =>
      (!filter || t.status === filter) &&
      fold(t.name + " " + t.tag).includes(fold(search.trim())),
  );
  return (
    <section className="hub-panel">
      <div className="hub-heading">
        <div>
          <p className="overline">Lista de equipos</p>
          <h2>Clubes inscritos</h2>
        </div>
        <span aria-live="polite">
          {visible.length} / {teams.length}
        </span>
      </div>
      <div className="entrant-filters">
        <label>
          <Search size={16} /> Buscar club
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Nombre o siglas"
          />
        </label>
        <label>
          Estado del check-in
          <select value={filter} onChange={(e) => setFilter(e.target.value)}>
            <option value="">Todos</option>
            {Object.entries(labels).map(([k, v]) => (
              <option value={k} key={k}>
                {v}
              </option>
            ))}
          </select>
        </label>
      </div>
      <ul className="entrant-list">
        {visible.map((t) => (
          <li key={t.id}>
            <Link href={"/clubes/" + t.slug}>
              <ClubBadge slug={t.slug} tag={t.tag} size={44} />
              <div>
                <strong>{t.name}</strong>
                <span>
                  {labels[t.status]}
                  {t.placement && " · " + t.placement}
                </span>
              </div>
              ↗
            </Link>
          </li>
        ))}
      </ul>
      {!visible.length && (
        <p>
          {teams.length
            ? "Ningún club coincide con estos filtros."
            : "La lista se actualizará al inscribirse el primer club."}
        </p>
      )}
    </section>
  );
}
