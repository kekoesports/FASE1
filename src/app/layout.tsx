import "./globals.css";
import "./tournament.css";
import "./circuit-refresh.css";
import "./support.css";
import type { Metadata } from "next";
import { brand } from "@/lib/brand";

export const metadata: Metadata = {
  title: { default: `${brand().name} · ${brand().tagline}`, template: `%s · ${brand().name}` },
  icons: { icon: "/fase1.svg" },
  description: "Liga de clubes amateur de League of Legends, Counter-Strike 2 y VALORANT.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es">
      <body className="flex min-h-screen flex-col text-base leading-[1.45]">{children}</body>
    </html>
  );
}
