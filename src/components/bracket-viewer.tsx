"use client";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import type { ViewerData } from "brackets-viewer";
import { BracketActions, type MatchActions } from "./bracket-actions";
import "brackets-viewer/dist/brackets-viewer.min.css";
import "./bracket-viewer.css";

export type ViewerMatch = MatchActions & { label: string; state: string };
type Slot = { node: HTMLElement; match: ViewerMatch };
type Club = { id: number; slug: string; tag: string; image: string | null };

export function BracketViewer({
  data,
  matches,
  clubs,
  rounds,
  children,
}: {
  data: ViewerData;
  matches: ViewerMatch[];
  clubs: Club[];
  rounds: string[];
  children: ReactNode;
}) {
  const host = useRef<HTMLDivElement>(null);
  const id = useId();
  const [slots, setSlots] = useState<Slot[]>([]);
  useEffect(() => {
    const root = host.current;
    if (!root) return;
    let active = true;
    setSlots([]);
    // Each render owns its own mount, including during client-side navigation.
    const mount = document.createElement("div");
    mount.className = "brackets-viewer fase-viewer";
    mount.id = "stage-" + id;
    root.replaceChildren(mount);
    async function draw() {
      await import("brackets-viewer/dist/brackets-viewer.min.js");
      if (!active) return;
      const viewer = window.bracketsViewer;
      viewer.setParticipantImages(
        clubs.flatMap((c) =>
          c.image ? [{ participantId: c.id, imageUrl: c.image }] : [],
        ),
      );
      await viewer.render(data, {
        selector: "#" + CSS.escape(mount.id),
        clear: true,
        showSlotsOrigin: false,
        participantOriginPlacement: "none",
        showPopoverOnMatchLabelClick: false,
        customRoundName: (info) => rounds[info.roundNumber - 1],
      });
      if (!active) return;
      const next: Slot[] = [];
      const records = new Map(matches.map((m) => [m.id, m]));
      const teams = new Map(clubs.map((c) => [c.id, c]));
      for (const el of mount.querySelectorAll<HTMLElement>(
        ".match[data-match-id]",
      )) {
        const match = records.get(Number(el.dataset.matchId));
        const box = el.querySelector<HTMLElement>(".opponents");
        if (!match || !box) continue;
        box.setAttribute("role", "group");
        box.setAttribute("aria-label", match.label);
        const label =
          box.querySelector(":scope > span") ?? document.createElement("span");
        label.className = "match-caption";
        label.textContent = match.state;
        if (!label.parentElement) box.prepend(label);
        for (const part of box.querySelectorAll<HTMLElement>(".participant")) {
          const name = part.querySelector(".name");
          if (!name) continue;
          const club = teams.get(Number(part.dataset.participantId));
          if (!club) {
            name.textContent = match.official ? "Pase directo" : "Por decidir";
            continue;
          }
          const link = document.createElement("a");
          link.href = "/clubes/" + encodeURIComponent(club.slug);
          link.append(...Array.from(name.childNodes));
          const img = link.querySelector("img");
          if (img) {
            img.alt = "";
            img.dataset.club = club.slug;
          } else {
            const badge = document.createElement("b");
            badge.className = "bracket-monogram";
            badge.setAttribute("aria-hidden", "true");
            badge.textContent = club.tag;
            link.prepend(badge);
          }
          name.append(link);
        }
        const footer = document.createElement("div");
        box.append(footer);
        next.push({ node: footer, match });
      }
      if (next.length !== matches.length) throw new Error("Cuadro incompleto");
      setSlots(next);
    }
    draw().catch((error) => {
      if (active) {
        console.warn("FASE1: se muestra el cuadro de respaldo.", error);
        mount.replaceChildren();
        setSlots([]);
      }
    });
    return () => {
      active = false;
      mount.remove();
    };
  }, [data, matches, clubs, rounds, id]);
  return (
    <>
      <div ref={host} data-rounds={rounds.length} className="bracket-canvas" hidden={!slots.length} />
      {slots.map(({ node, match }) =>
        createPortal(<BracketActions match={match} />, node, match.id),
      )}
      {!slots.length && children}
    </>
  );
}
