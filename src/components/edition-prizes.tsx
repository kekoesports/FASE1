import { EditionTrophy } from "./edition-trophy";
export function PrizeFields() {
  return (
    <fieldset className="prize-fields full">
      <legend>Premios de la edición</legend>
      {["gold", "silver", "bronze"].map((k, i) => (
        <label key={k}>
          {i + 1}.º puesto
          <input
            name={k}
            maxLength={160}
            placeholder={
              [
                "Camisetas del club para los titulares",
                "Sesión con un entrenador",
                "Pack digital del circuito",
              ][i]
            }
          />
        </label>
      ))}
    </fieldset>
  );
}
export function EditionPrizes({
  t,
}: {
  t: { name: string; slug: string; id: number; prizes: string[] };
}) {
  return (
    <section className="prize-display" aria-label="Premios de la edición">
      <EditionTrophy name={t.name} edition={t.id} interactive />
      <div>
        <p className="overline">En juego</p>
        <h2>Trofeo de {t.name}</h2>
        {t.prizes.some(Boolean) ? (
          <ol>
            {t.prizes.map(
              (p, i) =>
                p && (
                  <li key={i}>
                    <strong>{i + 1}.º</strong> {p}
                  </li>
                ),
            )}
          </ol>
        ) : (
          <p>El club campeón incorpora este trofeo a su palmarés.</p>
        )}
      </div>
    </section>
  );
}
