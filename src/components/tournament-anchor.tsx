"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
export function LegacyTournamentAnchor() {
  const router = useRouter();
  useEffect(() => {
    const u = new URL(window.location.href);
    if (u.searchParams.has("vista")) return;
    const legacy: Record<string, string> = {
      "#cuadro": "cuadro",
      "#inscritos": "participantes",
    };
    const view = legacy[u.hash];
    if (view) router.replace(u.pathname + "?vista=" + view + "#edicion");
  }, [router]);
  return null;
}
