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
    <Shell active={g.slug} game={g.slug}>
      <div className="placeholder-art">
        <div className="mx-auto flex min-h-[260px] max-w-[1280px] flex-col justify-end gap-3 px-4 pb-10 pt-12 sm:min-h-[320px] sm:px-8">
          <span className="self-end rounded-md border border-dashed border-bg px-2.5 py-1 font-mono text-[11px] font-semibold tracking-[0.08em] text-bg">IMAGEN DEL JUEGO A SANGRE</span>
          <span className="mt-auto font-mono text-sm font-semibold tracking-[0.1em] text-bg">TEMPORADA 2026-27</span>
          <Link href={`/${g.slug}`} className="no-underline">
            <span className="block text-[clamp(52px,10vw,148px)] font-extrabold leading-[0.88] tracking-[-0.03em] text-bg">{g.name}</span>
          </Link>
        </div>
      </div>
      <GameTabs slug={g.slug} name={g.name} />
      <div className="mx-auto w-full max-w-[1280px] px-4 pb-22 pt-12 sm:px-8">{children}</div>
    </Shell>
  );
}
