import type { ReactNode } from "react";
import { Header, Footer } from "./site";
import { isCreatorDemo } from "@/lib/creator-demo";
import { TerrainPreview } from "./terrain-preview";

export function Shell({ children, game, tactical = false }: { children: ReactNode; active?: string; game?: string; tactical?: boolean }) {
  return (
    <div data-game={game} data-tactical={tactical || undefined} className="flex min-h-screen flex-col">
      <a href="#contenido" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded focus:bg-brand focus:px-3 focus:py-2 focus:text-on-brand">Saltar al contenido</a>
      <Header />
      {tactical && isCreatorDemo() && <TerrainPreview />}
      <main id="contenido" className="flex flex-1 flex-col">{children}</main>
      <Footer />
    </div>
  );
}
