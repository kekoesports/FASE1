import {publicOrigin} from "@/lib/seo";
import "./globals.css";
import "./tournament.css";
import "./circuit-refresh.css";
import "./support.css";
import "./jornada.css";
import "./comunidad.css";
import "./circuito-social.css";
import "./neon-tactico.css";
import "./site-navigation.css";
import "./noticia.css";
import "./perfiles.css";
import "./profile-collection.css";
import "./campanas.css";
import "./calendar-navigation.css";
import type { Metadata } from "next";
import { brand } from "@/lib/brand";

export const metadata: Metadata = {
  ...(!publicOrigin()?{robots:{index:false,follow:false}}:{}),
  title: { default: `${brand().name} · ${brand().tagline}`, template: `%s · ${brand().name}` },
  icons: { icon: "/fase1.svg" },
  description: "Competiciones amateur y semiprofesionales de esports en España. Inscribe a tu club en torneos de VALORANT, League of Legends y CS2, o crea una copa para tu comunidad.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es">
      <body className="flex min-h-screen flex-col text-base leading-[1.45]">{children}</body>
    </html>
  );
}
