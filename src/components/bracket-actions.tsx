import Link from "next/link";

export type MatchActions = {
  id: number;
  official: boolean;
  room: boolean;
  sheet: string | null;
};
export function BracketActions({ match }: { match: MatchActions }) {
  return (
    <div className="bracket-actions">
      <Link className="bracket-open" prefetch={false} href={"/partidos/" + match.id}>Ver encuentro ↗</Link>
      {match.room && (
        <Link href={"/partidos/" + match.id + "#chat"}>
          {match.official ? "Consultar chat" : "Chat con el rival"} ↗
        </Link>
      )}
      {match.sheet && <Link href={match.sheet}>Ver acta ↗</Link>}
    </div>
  );
}
