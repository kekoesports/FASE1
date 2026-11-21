"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import Link from "next/link";
import {
  ArrowUpRight,
  ChevronDown,
  Layers3,
  Menu,
  UserRound,
  X,
} from "lucide-react";
import { Logo } from "./ui";

type Circuit = { slug: string; name: string; short: string; accent: string };
const sections = [
  ["/noticias", "Noticias"],
  ["/creadores", "Creadores"],
  ["/clubes", "Clubes"],
] as const;
const artwork = new Set(["valorant", "league-of-legends", "counter-strike-2"]);

export function MainNavigation({
  games,
  account,
  panel,
}: {
  games: Circuit[];
  account: string | null;
  panel: boolean;
}) {
  const path = usePathname();
  const active = (href: string) => path === href || path.startsWith(href + "/");
  const circuit = games.find((g) => active("/" + g.slug));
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
  const links = sections.map(([href, label]) => (
    <Link
      key={href}
      href={href}
      aria-current={active(href) ? "page" : undefined}
    >
      {label}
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
            <Layers3 size={17} className="nav-wide" />
            <span className="nav-wide">{circuit?.short ?? "Circuitos"}</span>
            <ChevronDown size={14} className="nav-wide" />
            {open ? (
              <X size={19} className="nav-small" />
            ) : (
              <Menu size={19} className="nav-small" />
            )}
            <span className="nav-small">Menú</span>
          </button>
          <div id="circuit-directory" className="nav-directory" hidden={!open}>
            <div className="directory-inner">
              <p className="overline">Circuitos</p>
              <div className="directory-games">
                {games.map((g) => (
                  <Link
                    key={g.slug}
                    href={"/" + g.slug}
                    aria-current={active("/" + g.slug) ? "page" : undefined}
                  >
                    <span
                      className="nav-game-art"
                      style={{ borderBottomColor: g.accent }}
                    >
                      {artwork.has(g.slug) ? (
                        <img src={"/games/" + g.slug + ".webp"} alt="" />
                      ) : (
                        g.short
                      )}
                    </span>
                    <strong>{g.name}</strong>
                    <ArrowUpRight size={15} />
                  </Link>
                ))}
              </div>
              <div className="directory-community">{links}</div>
            </div>
          </div>
          <div className="nav-sections">{links}</div>
        </nav>
        <div className="nav-account">
          {panel && (
            <Link className="nav-panel" href="/admin">
              Panel
            </Link>
          )}
          <Link
            href={account ? "/cuenta" : "/entrar"}
            className="account-button"
          >
            <UserRound size={16} />
            <span>{account ?? "Acceso clubes"}</span>
          </Link>
        </div>
      </div>
    </header>
  );
}
