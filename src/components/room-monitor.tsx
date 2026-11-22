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
    const update = () => {
      if (document.visibilityState === "visible") router.refresh();
    };
    const poll = setInterval(update, intervalMs);
    document.addEventListener("visibilitychange", update);
    return () => {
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
