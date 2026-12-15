import "./mast.css";
import {SponsorStrip} from "@/components/sponsor-strip";
import { notFound } from "next/navigation";
import Link from "next/link";
import { Shell } from "@/components/shell";
import { GameTabs } from "@/components/game-tabs";
import { gameBySlug } from "@/lib/queries";

export const dynamic = "force-dynamic";

export default async function GameLayout({ children, params }: { children: React.ReactNode; params: Promise<{ game: string }> }) {
  const { game } = await params;
  const g = await gameBySlug(game);
  if (!g) notFound();
  return (
    <Shell tactical active={g.slug} game={g.slug}>
      <div className="game-mast circuit-mast">
        {["valorant","league-of-legends","counter-strike-2","rocket-league"].includes(g.slug) &&
          <img className="circuit-art" src={"/games/banners/"+g.slug+".webp"} alt="" />}
        <div><p className="overline">Circuito FASE1 / {g.short}</p>
          <Link href={"/"+g.slug}>{g.name}<i>.</i></Link>
        </div>
      </div>
      <GameTabs slug={g.slug} name={g.name} />
      <div className="mx-auto w-full max-w-[1280px] px-4 pb-22 pt-12 sm:px-8">{children}<SponsorStrip scope={g.slug}/></div>
    </Shell>
  );
}
