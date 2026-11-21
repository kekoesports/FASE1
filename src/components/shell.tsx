import type { ReactNode } from "react";
import { Header, Footer } from "./site";

export function Shell({ children, active, game }: { children: ReactNode; active?: string; game?: string }) {
  return (
    <div data-game={game} className="flex min-h-screen flex-col">
      <a href="#contenido" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded focus:bg-brand focus:px-3 focus:py-2 focus:text-on-brand">Saltar al contenido</a>
      <Header active={active} />
      <main id="contenido" className="flex flex-1 flex-col">{children}</main>
      <Footer />
    </div>
  );
}
