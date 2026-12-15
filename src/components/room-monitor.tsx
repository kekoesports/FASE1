"use client";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
export function RoomMonitor({
  deadline,
  intervalMs = 6000,
}: {
  deadline?: string;
  intervalMs?: number;
}) {
  const router = useRouter(),
    [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    if (!intervalMs) return;
    let active = true;
    let pending = false;
    const update = async () => {
      if (pending || document.hidden || !navigator.onLine) return;
      pending = true;
      try {
        // A failed RSC refresh can trigger a full navigation and lose a draft.
        const res = await fetch("/api/health", {
          cache: "no-store", signal: AbortSignal.timeout(3000), redirect: "error",
        });
        if (active && res.ok && !document.hidden && navigator.onLine) router.refresh();
      } catch {
        // Keep the current room mounted until the next successful poll.
      } finally {
        pending = false;
      }
    };
    // Distribute first refreshes when a whole round starts at once.
    let poll: ReturnType<typeof setInterval> | undefined;
    const first = setTimeout(() => {
      update();
      poll = setInterval(update, intervalMs);
    }, intervalMs * (0.5 + Math.random() / 2));
    window.addEventListener("online", update);
    document.addEventListener("visibilitychange", update);
    return () => {
      active = false;
      window.removeEventListener("online", update);
      clearTimeout(first);
      clearInterval(poll);
      document.removeEventListener("visibilitychange", update);
    };
  }, [router, intervalMs]);
  useEffect(() => {
    if (!deadline) return;
    const clock = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(clock);
  }, [deadline]);
  if (!deadline) return null;
  const left =
    now === null
      ? null
      : Math.max(0, Math.ceil((Date.parse(deadline) - now) / 1000));
  return (
    <strong className="room-clock" aria-label="Tiempo restante">
      {left === null
        ? "15 min"
        : Math.floor(left / 60) + ":" + String(left % 60).padStart(2, "0")}
    </strong>
  );
}
