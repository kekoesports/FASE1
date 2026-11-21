import Link from "next/link";
import type { ReactNode } from "react";
import { brand } from "@/lib/brand";

export function Symbol({ size = 30, light = false }: { size?: number; light?: boolean }) {
  const b = brand();
  if (b.key === "interclubes") {
    return (
      <svg aria-hidden="true" width={size} height={size} viewBox="0 0 44 44">
        <rect x="2" y="2" width="26" height="26" rx="6" fill={light ? "#0F9E87" : "#2EE6C5"} />
        <rect x="16" y="16" width="26" height="26" rx="6" fill={light ? "#111216" : "#F2F0EB"} />
        <path d="M22 16H28V22A6 6 0 0 1 22 28H16V22A6 6 0 0 1 22 16Z" fill={light ? "#F2F0EB" : "#111216"} />
      </svg>
    );
  }
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 44 44">
      <polygon points="2,6 11,6 21,38 12,38" fill={light ? "#0F9E87" : "#2EE6C5"} />
      <polygon points="42,6 33,6 23,38 32,38" fill={light ? "#111216" : "#F2F0EB"} />
    </svg>
  );
}

export function Wordmark({ className = "text-[21px]" }: { className?: string }) {
  const b = brand();
  if (b.key === "interclubes") return <span className={className}><span className="font-medium">INTER</span><span className="font-extrabold">CLUBES</span></span>;
  return <span className={`${className} font-extrabold tracking-[0.08em]`}>RIVALES</span>;
}

export function Logo() {
  const b = brand();
  return (
    <Link href="/" aria-label={`${b.name}, inicio`} className="inline-flex items-center gap-2.5 no-underline">
      <Symbol /> <Wordmark />
    </Link>
  );
}

export function Container({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`mx-auto w-full max-w-[1280px] px-4 sm:px-8 ${className}`}>{children}</div>;
}

export function Eyebrow({ children }: { children: ReactNode }) {
  return <span className="font-mono text-[13px] font-medium tracking-[0.1em] text-muted uppercase">{children}</span>;
}

export function SectionTitle({ children, id, as: As = "h2", size = "lg" }: { children: ReactNode; id?: string; as?: "h1" | "h2"; size?: "xl" | "lg" | "md" }) {
  const cls = size === "xl" ? "text-[clamp(44px,6.4vw,92px)] leading-[0.95]" : size === "lg" ? "text-[clamp(34px,4.4vw,60px)] leading-none" : "text-[28px] leading-[1.05]";
  return <As id={id} className={`m-0 ${cls} font-extrabold uppercase tracking-[-0.01em]`}>{children}<span className="text-brand">.</span></As>;
}

export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`rounded-[var(--radius-card)] border border-line bg-surface ${className}`}>{children}</div>;
}

const STATUS: Record<string, { label: string; cls: string; icon?: "dot" | "warn" | "check" | "clock" }> = {
  live: { label: "En juego", cls: "bg-brand text-on-brand border-brand", icon: "dot" },
  review: { label: "En revisión", cls: "border-warn text-warn", icon: "warn" },
  official: { label: "Oficial", cls: "border-muted text-ink", icon: "check" },
  scheduled: { label: "Programado", cls: "border-transparent text-muted px-0" },
  pending: { label: "Por decidir", cls: "border-transparent text-muted px-0" },
  held: { label: "Retenido para emisión", cls: "border-dashed border-muted text-ink" },
  registration: { label: "Inscripción abierta", cls: "border-brand text-brand" },
  checkin: { label: "Check-in", cls: "border-brand text-brand" },
  finished: { label: "Finalizado", cls: "border-muted text-ink", icon: "check" },
  draft: { label: "Borrador", cls: "border-dashed border-muted text-ink" },
  scheduled_news: { label: "Programada", cls: "border-brand text-brand", icon: "clock" },
  published: { label: "Publicada", cls: "border-muted text-ink", icon: "check" },
};

export function StatusPill({ status, label }: { status: string; label?: string }) {
  const s = STATUS[status] ?? { label: status, cls: "border-muted text-muted" };
  return (
    <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-1 text-xs font-semibold uppercase tracking-[0.06em] ${s.cls}`}>
      {s.icon === "dot" && <span aria-hidden className="size-2 rounded-full bg-on-brand" />}
      {s.icon === "warn" && <svg aria-hidden width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M12 3 2 21h20L12 3z" /><path d="M12 10v5" /><path d="M12 18h.01" /></svg>}
      {s.icon === "check" && <svg aria-hidden width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round"><path d="M4 12l5 5L20 6" /></svg>}
      {s.icon === "clock" && <svg aria-hidden width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></svg>}
      {label ?? s.label}
    </span>
  );
}

export function ClubBadge({ tag, size = 36 }: { tag: string; size?: number }) {
  return (
    <span aria-hidden className="inline-flex shrink-0 items-center justify-center rounded-lg border border-dashed border-muted font-mono font-semibold" style={{ width: size, height: size, fontSize: Math.max(10, size / 3.6) }}>
      {tag}
    </span>
  );
}

export function Placeholder({ label, className = "" }: { label: string; className?: string }) {
  return (
    <div className={`placeholder-art relative overflow-hidden ${className}`}>
      <span className="absolute right-3 top-3 rounded-md border border-dashed border-bg px-2.5 py-1 font-mono text-[11px] font-semibold tracking-[0.08em] text-bg">{label}</span>
    </div>
  );
}

export function Trophy({ tier, size = 120, locked = false, label }: { tier: "gold" | "silver" | "season"; size?: number; locked?: boolean; label: string }) {
  const [main, deep, shine] = tier === "silver" ? ["#C9CDD4", "#8E939C", "#EEF0F3"] : ["#E8B04B", "#C08A2E", "#F6D78F"];
  if (locked) {
    const st = { fill: "none", stroke: "#5A5E68", strokeWidth: 2, strokeDasharray: "3 3" };
    return (
      <svg role="img" aria-label={label} width={size} height={size} viewBox="0 0 64 64">
        <path d="M18 12h-6v4a8 8 0 0 0 8 8" {...st} /><path d="M46 12h6v4a8 8 0 0 1-8 8" {...st} />
        <path d="M18 8h28v14a14 14 0 0 1-28 0z" {...st} /><rect x="29" y="36" width="6" height="9" {...st} /><rect x="20" y="45" width="24" height="9" rx="2" {...st} />
      </svg>
    );
  }
  return (
    <svg role="img" aria-label={label} width={size} height={size} viewBox="0 0 64 64">
      <path d="M18 12h-6v4a8 8 0 0 0 8 8" fill="none" stroke={main} strokeWidth="3" />
      <path d="M46 12h6v4a8 8 0 0 1-8 8" fill="none" stroke={main} strokeWidth="3" />
      <path d="M18 8h28v14a14 14 0 0 1-28 0z" fill={main} />
      <path d="M24 12v9a8 8 0 0 0 4 7" fill="none" stroke={shine} strokeWidth="2" strokeLinecap="round" />
      {tier === "season" && <path d="M32 11l2.2 4.5 5 .7-3.6 3.5.9 5-4.5-2.4-4.5 2.4.9-5-3.6-3.5 5-.7z" fill={deep} />}
      <rect x="29" y="36" width="6" height="9" fill={deep} />
      <rect x="20" y="45" width="24" height="9" rx="2" fill={deep} />
    </svg>
  );
}

export function ArrowRight() {
  return <svg aria-hidden width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14" /><path d="M13 6l6 6-6 6" /></svg>;
}

export function DemoNote() {
  return <span className="text-[13px] text-muted">Clubes, jugadores y resultados de demostración</span>;
}
