"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import Link from "next/link";
import { Menu, UserRound, X } from "lucide-react";
import { PlayerPortrait } from "./player-portrait";
import { Logo } from "./ui";

type Circuit = { slug: string; name: string; short: string; accent: string };
const sections = [
  ["/noticias", "Noticias"],
  ["/creadores", "Creadores"],
  ["/clubes", "Clubes"],
  ["/partners", "Partners"],
  ["/recompensas", "Recompensas"],
] as const;
const artwork = new Set(["valorant", "league-of-legends", "counter-strike-2"]);

export function MainNavigation({
  games,
  account, avatar, member,
  panel,profile,alerts,
}: {
  games: Circuit[];
  member:boolean;
  account: string | null; avatar: { nick: string; src: string | null } | null;
  panel: boolean;
  profile?:string;
  alerts?:React.ReactNode;
}) {
  const path = usePathname();
  const active = (href: string) => path === href || path.startsWith(href + "/");

  const [open, setOpen] = useState(false);
  const root = useRef<HTMLElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    function outside(e: PointerEvent) {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    }
    function escape(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setOpen(false);
        toggle.current?.focus();
      }
    }
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", escape);
    };
  }, [open]);
  const links = sections.filter(([href])=>member || href!=="/recompensas").map(([href, label]) => (
    <Link
      key={href}
      href={href}
      aria-current={active(href) ? "page" : undefined}
    >
      <span>{label}</span>
    </Link>
  ));
  return (
    <header
      ref={root}
      className="site-head broadcast-head"
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false);
      }}
      onClick={(e) => {
        if ((e.target as Element).closest("a")) setOpen(false);
      }}
    >
      <div className="broadcast-bar">
        <Logo />
        <nav aria-label="Principal" className="broadcast-nav">
          <button
            ref={toggle}
            type="button"
            className="nav-switch"
            aria-expanded={open}
            aria-controls="circuit-directory"
            onClick={() => setOpen(!open)}
          >
            {open ? (
              <X size={19} className="nav-small" />
            ) : (
              <Menu size={19} className="nav-small" />
            )}
            <span className="nav-small">Menú</span>
          </button>
          <div id="circuit-directory" className="nav-directory" hidden={!open}>
            <div className="directory-inner">
              <div className="directory-community">{links}</div>
            </div>
          </div>
          <div className="nav-sections">{links}</div>
        </nav>
        <div className="nav-account">
          {alerts}
          {panel && (
            <Link className="nav-panel" href="/admin">
              Panel
            </Link>
          )}
          <Link
            href={profile ?? (account ? "/cuenta" : "/entrar")}
            className="account-button"
          >
            {avatar ? <PlayerPortrait {...avatar} size={25} /> : <UserRound size={16} />}
            <span>{account ?? "Acceso clubes"}</span>
          </Link>
        </div>
      </div>
      <nav className="game-rail" aria-label="Circuitos">
        {games.map((g) => (
          <Link
            key={g.slug}
            href={"/" + g.slug}
            aria-label={g.name}
            aria-current={active("/" + g.slug) ? "page" : undefined}
            style={{ "--game-color": g.accent } as React.CSSProperties}
          >
            {artwork.has(g.slug) && (
              <img src={"/games/" + g.slug + ".webp"} alt="" />
            )}
            <span className="rail-full">{g.name}</span>
            <span className="rail-short">
              {g.slug === "league-of-legends" ? "LoL" : g.short}
            </span>
          </Link>
        ))}
      </nav>
    </header>
  );
}
