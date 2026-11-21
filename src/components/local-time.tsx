"use client";
import { useEffect, useState } from "react";

/** Muestra la hora en la zona del visitante. En el servidor usa la zona del evento. */
export function LocalTime({ iso, mode = "time" }: { iso: string; mode?: "time" | "day" | "datetime" }) {
  const opts: Intl.DateTimeFormatOptions =
    mode === "time" ? { hour: "2-digit", minute: "2-digit" }
    : mode === "day" ? { weekday: "short", day: "numeric", month: "short" }
    : { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" };
  const fmt = (tz?: string) => new Intl.DateTimeFormat("es-ES", { ...opts, timeZone: tz }).format(new Date(iso));
  const [text, setText] = useState(() => fmt("Europe/Madrid"));
  useEffect(() => setText(fmt()), [iso]); // eslint-disable-line react-hooks/exhaustive-deps
  return <time dateTime={iso} suppressHydrationWarning>{text}</time>;
}
