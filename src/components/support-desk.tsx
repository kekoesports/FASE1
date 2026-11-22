"use client";
import {HelpRating} from "./help-rating";
import {helpAnswer} from "@/lib/keko";
import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { Headphones, X, Bell } from "lucide-react";
import type { SupportFeed } from "@/lib/support";
import { openTicket, changeTicket, claimAlert } from "@/app/soporte/actions";
type Room = { id: number; key: string };
export function ReportButton({ room }: { room: Room }) {
  return (
    <button
      className="cta secondary"
      onClick={() =>
        window.dispatchEvent(new CustomEvent("fase1-report", { detail: room }))
      }
    >
      Reportar un problema
    </button>
  );
}
const states: Record<string, string> = {
  open: "Por responder",
  assigned: "En curso",
  waiting: "Espera respuesta",
  closed: "Resuelto",
};
function ping(ctx: AudioContext) {
  const tone = ctx.createOscillator(),
    gain = ctx.createGain();
  const t = ctx.currentTime;
  tone.type = "sine";
  tone.frequency.setValueAtTime(660, t);
  tone.frequency.setValueAtTime(880, t + 0.12);
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(0.12, t + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.3);
  tone.connect(gain).connect(ctx.destination);
  tone.start(t);
  tone.stop(t + 0.32);
  tone.onended = () => {
    tone.disconnect();
    gain.disconnect();
  };
}
export function SupportDesk({
  staff,
  embedded = false,
  guest = false,
}: {
  guest?: boolean;
  staff: boolean;
  embedded?: boolean;
}) {
  const pathname = usePathname(),
    [open, setOpen] = useState(embedded),
    [view, setView] = useState<"list" | "help" | "new" | "thread">(
      staff ? "list" : "help",
    );
  const [room, setRoom] = useState<Room | null>(null),
    [selected, setSelected] = useState(0),
    [feed, setFeed] = useState<SupportFeed | null>(null),
    [question, setQuestion] = useState(""),
    [asked, setAsked] = useState(""),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false),
    [sound, setSound] = useState(false),
    [notice, setNotice] = useState<{ id: number; post: number } | null>(null),
    [desktop, setDesktop] = useState(false);
  const ctx = useRef<AudioContext | null>(null),
    cursor = useRef<number | null>(null),
    version = useRef(0),
    requestKey = useRef(""),
    desktopRef = useRef(false);
  const greeted = useRef(false);
  const [idleGreeting,setIdleGreeting] = useState(false);
  useEffect(()=>{
    const key="fase1-keko-greeting";
    if(embedded || staff)return;
    const remember=()=>{greeted.current=true;try{sessionStorage.setItem(key,"1");}catch{}};
    if(open){remember();return;}
    try{if(sessionStorage.getItem(key))return;}catch{}
    if(greeted.current)return;
    let timer:ReturnType<typeof setTimeout>;
    const reset=()=>{
      clearTimeout(timer);
      if(document.hidden)return;
      timer=setTimeout(()=>{
        if(document.activeElement?.closest("input,textarea,select,[contenteditable=true]") || document.querySelector('[aria-modal="true"],dialog[open]')){reset();return;}
        remember();setIdleGreeting(true);setView("help");setOpen(true);
      },60000);
    };
    const events=["pointermove","pointerdown","keydown","scroll","focusin"];
    for(const event of events)window.addEventListener(event,reset,{passive:true,capture:true});
    document.addEventListener("visibilitychange",reset);reset();
    return ()=>{clearTimeout(timer);for(const event of events)window.removeEventListener(event,reset,true);document.removeEventListener("visibilitychange",reset);};
  },[open,staff,embedded,pathname]);
  const thread = (id: number) => {
    setSelected(id);
    setNotice(null);
    setError("");
    setView("thread");
    setOpen(true);
  };
  const refresh = useCallback(async () => {
    const revision = ++version.current;
    const res = await fetch(
      "/api/soporte?ticket=" +
        selected +
        "&partido=" +
        (room?.id || 0) +
        (cursor.current === null ? "" : "&after=" + cursor.current),
      { cache: "no-store" },
    );
    if (!res.ok) throw Error("No se pudo cargar la bandeja.");
    const data: SupportFeed = await res.json();
    if (revision !== version.current) return;
    setFeed(data);
    const prior = cursor.current;
    cursor.current = prior ?? 0;
    for (const event of data.events) {
      cursor.current = Math.max(cursor.current, event.id);
      if (prior === null || event.id <= prior) continue;
      setNotice({ id: event.ticket, post: event.id });
      if (
        (ctx.current?.state === "running" || desktopRef.current) &&
        (await claimAlert(event.id))
      ) {
        if (ctx.current?.state === "running") ping(ctx.current);
        if (
          desktopRef.current &&
          typeof Notification !== "undefined" &&
          Notification.permission === "granted"
        ) {
          try {
            const n = new Notification("FASE1 · Nueva respuesta o reporte", {
              body: "Abre el expediente #" + event.ticket,
              tag: "fase1-" + event.id,
            });
            n.onclick = () => {
              window.focus();
              thread(event.ticket);
              n.close();
            };
          } catch {
            /* El aviso dentro de la web sigue disponible. */
          }
        }
      }
    }
  }, [selected, room]);
  useEffect(() => {
    let alive = true;
    const run = () =>
      refresh().catch(() => {
        if (alive) setError("Sin conexión con soporte. Reintentando…");
      });
    if (guest && !open) return;
    run();
    if (guest) return;
    const timer = setInterval(run, staff || open ? 3500 : 15000);
    window.addEventListener("focus", run);
    return () => {
      alive = false;
      version.current++;
      clearInterval(timer);
      window.removeEventListener("focus", run);
    };
  }, [refresh, staff, open, guest]);
  useEffect(() => {
    setRoom(null);
    setAsked("");
    function report(e: Event) {
      setRoom((e as CustomEvent<Room>).detail);
      setQuestion("");
      setAsked("");
      setError("");
      setOpen(true);
      setView("help");
    }
    window.addEventListener("fase1-report", report);
    return () => window.removeEventListener("fase1-report", report);
  }, [pathname]);
  useEffect(() => {
    const id = Number(
      new URLSearchParams(window.location.search).get("ticket"),
    );
    if (Number.isSafeInteger(id) && id > 0) thread(id);
  }, []);
  useEffect(
    () => () => {
      void ctx.current?.close();
    },
    [],
  );
  async function toggleSound() {
    try {
      if (sound) {
        await ctx.current?.suspend();
        setSound(false);
      } else {
        ctx.current ??= new AudioContext();
        await ctx.current.resume();
        ping(ctx.current);
        setSound(true);
      }
    } catch {
      setError("El navegador no ha permitido reproducir audio.");
    }
  }
  async function notifications() {
    if (desktopRef.current) {
      desktopRef.current = false;
      setDesktop(false);
      return;
    }
    if (typeof Notification === "undefined") {
      setError("Este navegador admite el aviso dentro de la web.");
      return;
    }
    let ok = false;
    try {
      ok = (await Notification.requestPermission()) === "granted";
    } catch {
      setError("Permiso de notificaciones no disponible.");
      return;
    }
    desktopRef.current = ok;
    setDesktop(ok);
    if (!ok)
      setError(
        "Permiso de notificaciones desactivado. Los avisos siguen en esta página.",
      );
  }
  async function act(
    form: HTMLFormElement,
    op: "new" | "reply" | "note" | "take" | "close" | "reopen",
  ) {
    if (busy) return;
    setBusy(true);
    setError("");
    const f = new FormData(form);
    const key = (requestKey.current ||= crypto.randomUUID());
    try {
      const result =
        op === "new"
          ? await openTicket({
              key,
              subject: String(f.get("subject") || ""),
              category: String(f.get("category")) as "consulta",
              body: String(f.get("body") || ""),
              urgent: f.has("urgent"),
              match: room?.id ?? null,
              room: room?.key ?? null,
            })
          : await changeTicket({
              id: selected,
              key,
              op,
              body: String(f.get("body") || ""),
            });
      if ("error" in result) {
        setError(result.error || "Operación rechazada.");
        return;
      }
      requestKey.current = "";
      form.reset();
      thread(result.id);
      await refresh();
    } catch {
      setError("No se ha confirmado la operación. Puedes reintentar.");
    } finally {
      setBusy(false);
    }
  }
  const answer=helpAnswer(asked,feed?.answers??[]);
  const ticket = feed?.selected?.id === selected ? feed.selected : null;
  return (
    <div className={embedded ? "desk-embedded" : "desk-dock"}>
      {!embedded && notice && !open && (
        <button
          className="desk-toast"
          aria-live="polite"
          onClick={() => thread(notice.id)}
        >
          Nuevo aviso · Expediente #{notice.id} ↗
        </button>
      )}
      {!embedded && !open && (
        <button
          className="desk-launch"
          aria-label={"Agente KEKO · "+(staff ? "Abrir soporte de organización" : "Pedir ayuda")}
          onClick={() => setOpen(true)}
        >
          <img className="keko-face" src="/guia-fase1.webp" alt=""/>
          Agente KEKO
          {staff && !!feed?.count && <b>{feed.count}</b>}
        </button>
      )}
      {open && (
        <section className="desk-window" aria-label="Agente KEKO">
          <header>
            <div>
              <small>FASE1 / {staff ? "Organización" : "Atención"}</small>
              <h2><img className="keko-face" src="/guia-fase1.webp" alt=""/> Agente KEKO</h2>
            </div>
            {!embedded && (
              <button
                aria-label="Cerrar soporte"
                onClick={() => {setOpen(false);setIdleGreeting(false);}}
              >
                <X />
              </button>
            )}
          </header>
          {idleGreeting && view==="help" && <p className="keko-greeting" role="status">¿Te ayudo? Dime qué quieres hacer en FASE1.</p>}
          <nav>
            {!guest && (
              <button
                type="button"
                onClick={() => {
                  setSelected(0);
                  setError("");
                  setView("list");
                }}
              >
                Expedientes {feed?.count ?? ""}
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setView("help");
                setError("");
              }}
            >
              Ayuda rápida
            </button>
          </nav>
          {staff && (
            <div className="desk-tools">
              <button type="button" aria-pressed={sound} onClick={toggleSound}>
                {sound ? "Silenciar avisos" : "Activar sonido"}
              </button>
              <button
                type="button"
                aria-pressed={desktop}
                onClick={notifications}
              >
                {desktop ? "Desactivar notificaciones" : "Avisos del navegador"}
              </button>
            </div>
          )}
          {notice && (
            <button className="desk-notice" onClick={() => thread(notice.id)}>
              <Bell size={15} /> Nuevo aviso · Expediente #{notice.id}
            </button>
          )}
          {error && <p role="alert">{error}</p>}
          {view === "list" && (
            <div className="desk-list">
              {!feed?.list.length && <p>Todavía no hay expedientes.</p>}
              {feed?.list.map((t) => (
                <button key={t.id} onClick={() => thread(t.id)}>
                  <small>
                    #{t.id} · {t.urgent ? "Urgente · " : ""}
                    {states[t.status]}
                  </small>
                  <strong>{t.subject}</strong>
                </button>
              ))}
              {!staff && (
                <button onClick={() => setView("new")}>Abrir reporte</button>
              )}
            </div>
          )}
          {view === "help" && (
            <div className="desk-help">
              <h3>{room ? "Ayuda de este partido" : "Pregunta a KEKO"}</h3>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  setAsked(question);
                }}
              >
                <label>
                  Tu pregunta
                  <input
                    value={question}
                    onChange={(e) => setQuestion(e.target.value)}
                    required
                    maxLength={300}
                  />
                </label>
                <button>Consultar</button>
              </form>
              <div className="desk-suggestions">
                {feed?.answers.slice().sort((a,b)=>Number(/check-in/i.test(b.question))-Number(/check-in/i.test(a.question))).slice(0, 5).map((a) => (
                  <button
                    key={a.question}
                    onClick={() => {
                      setQuestion(a.question);
                      setAsked(a.question);
                    }}
                  >
                    {a.question}
                  </button>
                ))}
              </div>
              {asked && (
                <div className="desk-answer" role="status">
                  {answer ? (
                    <>
                      <p>{answer.answer}</p>
                      <a href={answer.source}>Consultar la fuente ↗</a>{answer.id&&<HelpRating key={answer.id} id={answer.id}/>}
                    </>
                  ) : (
                    <p>Esta pregunta necesita una persona de organización.</p>
                  )}
                </div>
              )}
              {guest ? (
                <a className="cta" href="/entrar">
                  Entrar para contactar con organización
                </a>
              ) : (
                !staff && (
                  <button className="cta" onClick={() => setView("new")}>
                    Hablar con organización
                  </button>
                )
              )}
            </div>
          )}
          {view === "new" && (
            <form
              className="desk-form"
              onSubmit={(e) => {
                e.preventDefault();
                void act(e.currentTarget, "new");
              }}
            >
              <h3>
                {room ? "Reporte del partido #" + room.id : "Nuevo reporte"}
              </h3>
              <label>
                Asunto
                <input
                  name="subject"
                  required
                  minLength={3}
                  maxLength={100}
                  defaultValue={asked.slice(0, 100)}
                />
              </label>
              <label>
                Tipo
                <select name="category" aria-label="Tipo">
                  <option value="consulta">Consulta</option>
                  <option value="tecnica">Incidencia técnica</option>
                  <option value="conducta">Conducta (privado)</option>
                  {room && (
                    <option value="resultado">
                      Reclamar el resultado a arbitraje
                    </option>
                  )}
                </select>
              </label>
              <label>
                Descripción
                <textarea
                  aria-label="Descripción"
                  name="body"
                  required
                  minLength={2}
                  maxLength={2000}
                  defaultValue={
                    asked && answer ? asked + "\n" + answer.answer : asked
                  }
                />
              </label>
              <label>
                <input type="checkbox" name="urgent" /> Bloquea la competición
              </label>
              <button className="cta" disabled={busy}>
                Enviar reporte
              </button>
            </form>
          )}
          {view === "thread" && ticket && (
            <div className="desk-thread">
              <small>
                #{ticket.id} · {states[ticket.status]} · {ticket.category}
              </small>
              <h3>{ticket.subject}</h3>
              {ticket.matchId && (
                <a href={"/cuenta/partidos/" + ticket.matchId}>
                  {ticket.fixture} · Sala del partido ↗
                </a>
              )}
              {ticket.evidence.map((e) => (
                <a
                  key={e.id}
                  href={"/api/capturas/" + e.id}
                  target="_blank"
                  rel="noopener"
                >
                  Captura · {e.caption} ↗
                </a>
              ))}
              {staff && ticket.disputeId && (
                <a href={"/admin/partidos#recl"}>Resolver en arbitraje ↗</a>
              )}
              <ol>
                {feed?.posts.map((p) => (
                  <li key={p.id} data-staff={p.writer === "organización"}>
                    <small>
                      {p.internal ? "Nota interna · " : ""}
                      {p.writer === "club" && p.nick ? p.nick : p.writer}
                    </small>
                    <p>{p.body}</p>
                  </li>
                ))}
              </ol>
              <form
                className="desk-form"
                onSubmit={(e) => {
                  e.preventDefault();
                  const op =
                    (
                      (e.nativeEvent as SubmitEvent)
                        .submitter as HTMLButtonElement
                    )?.value || "reply";
                  void act(e.currentTarget, op as "reply");
                }}
              >
                {ticket.status !== "closed" ? (
                  <>
                    <label>
                      Respuesta
                      <textarea
                        aria-label="Respuesta"
                        name="body"
                        maxLength={2000}
                      />
                    </label>
                    <div>
                      <button className="cta" value="reply" disabled={busy}>
                        Enviar respuesta
                      </button>
                      {staff && (
                        <>
                          <button value="note" disabled={busy}>
                            Nota interna
                          </button>
                          {!ticket.assigned && (
                            <button value="take" disabled={busy}>
                              Asignarme
                            </button>
                          )}
                          {!ticket.disputeId && (
                            <button value="close" disabled={busy}>
                              Resolver ticket
                            </button>
                          )}
                        </>
                      )}
                    </div>
                  </>
                ) : (
                  !ticket.disputeId && (
                    <button value="reopen" disabled={busy}>
                      Reabrir expediente
                    </button>
                  )
                )}
              </form>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
