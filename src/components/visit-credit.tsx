"use client";
import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { registerVisit } from "@/app/cuenta/kekos/visita";
export function VisitCredit() {
  const path = usePathname(),
    router = useRouter();
  useEffect(() => {
    let alive = true,
      pending = false;
    async function visit() {
      if (document.visibilityState !== "visible" || pending) return;
      pending = true;
      try {
        if ((await registerVisit()) && alive && path === "/cuenta/kekos")
          router.refresh();
      } catch {
        /* La siguiente visita reintenta el abono. */
      } finally {
        pending = false;
      }
    }
    void visit();
    document.addEventListener("visibilitychange", visit);
    return () => {
      alive = false;
      document.removeEventListener("visibilitychange", visit);
    };
  }, [path, router]);
  return null;
}
