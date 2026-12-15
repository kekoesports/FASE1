import Link from "next/link";
import {
  Flag,
  Swords,
  Trophy,
  Gamepad2,
  MonitorPlay,
} from "lucide-react";
import { coinRates } from "@/lib/kekos";

export function CoinHero({ wallet = false }: { wallet?: boolean }) {
  return (
    <header className="coin-hero">
      <div>
        <span className="overline">FASE1 / Recompensas</span>
        <h1>{wallet ? "Mis recompensas" : "Recompensas"}</h1>
        <p>
          De la primera partida a la final, tu recorrido en el circuito suma
          kekos. Elige una recompensa y canjéala a precio fijo.
        </p>
        <nav>
          <a className="cta" href="#recompensas">
            Ver catálogo ↓
          </a>{" "}
          <Link className="link" href="/recompensas#ranking">Ranking de kekos ↗</Link>{" "}
          <Link className="link" href={wallet ? "/recompensas" : "/cuenta/kekos"}>
            {wallet ? "Cómo se consiguen" : "Mi saldo y canjes"} ↗
          </Link>
        </nav>
      </div>
      <div className="coin-stack" aria-hidden="true">
        <i>₭</i>
        <i>₭</i>
        <i>₭</i>
      </div>
    </header>
  );
}
export function CoinMissions() {
  const list = [
    {
      icon: Swords,
      n: coinRates.series,
      title: "Juega una serie",
      detail: "Cuenta cuando el acta es oficial y eres titular.",
    },
    {
      icon: Flag,
      n: coinRates.event,
      title: "Estrena torneo",
      detail: "Por tu primera serie oficial de cada edición.",
    },
    {
      icon: Trophy,
      n: coinRates.title,
      title: "Gana el torneo",
      detail: "Una vez por edición para el club campeón y cada jugador que disputó una serie oficial con él.",
    },
  ];
  return (
    <section aria-labelledby="misiones">
      <h2 id="misiones">Cómo ganar kekos</h2>
      <div className="coin-missions">
        {list.map(({ icon: Icon, n, title, detail }) => (
          <article key={title}>
            <Icon size={22} />
            <b>+{n}</b>
            <h3>{title}</h3>
            <p>{detail}</p>
          </article>
        ))}
      </div>
      <p>
        Los clubes suman los mismos puntos competitivos en su propio saldo. Los pases automáticos y las incomparecencias
        de servidor quedan fuera del cómputo.
      </p>
    </section>
  );
}
export function RewardArt({ title }: { title: string }) {
  const jersey = /camiseta/i.test(title),
    steam = /steam/i.test(title),
    slug = /korvax/i.test(title)
      ? "korvax"
      : /melilla/i.test(title)
        ? "melilla-titans"
        : null;
  return (
    <div
      className={
        "reward-art " + (jersey ? "kit" : steam ? "credit" : "training")
      }
      aria-hidden="true"
    >
      {jersey ? (
        <div className="kit-mockup">
          {slug && <img src={"/clubes/" + slug + ".webp"} alt="" />}
        </div>
      ) : steam ? (
        <div className="steam-card">
          <Gamepad2 />
          <small>STEAM</small>
          <b>{title.match(/\d+\s*€/)?.[0]}</b>
        </div>
      ) : (
        <div className="training-art">
          <MonitorPlay size={48} />
          <b>FASE1</b>
        </div>
      )}
    </div>
  );
}
