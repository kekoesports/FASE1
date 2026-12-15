"use client";
import { useEffect, useRef, useState } from "react";
import {useRouter} from "next/navigation";
import { PlayerPortrait } from "@/components/player-portrait";
import { Send, MessageCircle } from "lucide-react";
import { postMessage, refreshRoom } from "./actions";
import type { readRoom } from "@/lib/match-chat";
type Data = NonNullable<Awaited<ReturnType<typeof readRoom>>>;
export function MatchChat({ initial }: { initial: Data }) {
  const router=useRouter();
  const [data, setData] = useState<Data | null>(initial),
    [text, setText] = useState(""),
    [notice, setNotice] = useState(""),
    [busy, setBusy] = useState(false);
  const [history, setHistory] = useState<number | undefined>(),
    [revision, setRevision] = useState(0);
  const box = useRef<HTMLDivElement>(null),
    follow = useRef(true),
    sending = useRef(false),
    request = useRef("");
  const key =
    initial.room.id + "-" + initial.room.regA + "-" + initial.room.regB;
  useEffect(() => {
    let active = true,
      timer: ReturnType<typeof setTimeout>;
    const offline = () => setNotice("Conexión interrumpida. Intentando reconectar…");
    window.addEventListener("offline", offline);
    async function sync() {
      try {
        if (!navigator.onLine) offline();
        else if (!document.hidden) {
          const next = await refreshRoom(initial.room.id, history);
          if (active) {
            if (!next) router.refresh();
            setData(
              next &&
                next.room.regA === initial.room.regA &&
                next.room.regB === initial.room.regB
                ? next
                : null,
            );
            setNotice((prev) => (prev.startsWith("Conexión") ? "" : prev));
          }
        }
      } catch {
        if (active) setNotice("Conexión interrumpida. Intentando reconectar…");
      }
      if (active) timer = setTimeout(sync, 4000);
    }
    sync();
    return () => {
      window.removeEventListener("offline", offline);
      active = false;
      clearTimeout(timer);
    };
  }, [
    initial.room.id,
    initial.room.regA,
    initial.room.regB,
    history,
    revision,
  ]);
  useEffect(() => {
    if (follow.current && !history && box.current)
      box.current.scrollTop = box.current.scrollHeight;
  }, [data, history]);
  if (!data) return <p role="status">Ya no tienes acceso a esta sala.</p>;
  const room = data.room,
    archived = room.status === "official";
  return (
    <section id="chat" className="conversation">
      <div className="chat-heading">
        <div>
          <p className="overline">
            {room.tagA} / {room.tagB}
          </p>
          <h2>Chat del partido</h2>
        </div>
        <span>{archived ? "Archivado" : "Sala abierta"}</span>
      </div>
      <div className="chat-history">
        {data.hasOlder && (
          <button
            className="link"
            onClick={() => setHistory(data.messages[0].id)}
          >
            Mensajes anteriores
          </button>
        )}
        {history && (
          <button
            className="link"
            onClick={() => {
              follow.current = true;
              setHistory(undefined);
            }}
          >
            Volver a recientes
          </button>
        )}
      </div>
      <div
        className="chat-log"
        ref={box}
        onScroll={(e) => {
          const n = e.currentTarget;
          follow.current = n.scrollHeight - n.scrollTop - n.clientHeight < 35;
        }}
        role="log"
        aria-label="Conversación de los dos equipos"
        aria-live="polite"
      >
        {!data.messages.length && (
          <p className="chat-empty">
            <MessageCircle />
            Todavía no hay mensajes entre los equipos.
          </p>
        )}
        {data.messages.map((m) => (
          <article key={m.id} data-own={m.team === (room.ownReg === null ? "Organización" : room.ownReg === room.regA ? room.tagA : room.tagB)}>
            <header>
              <PlayerPortrait nick={m.nick} src={m.portrait} size={25} />
              <b>{m.nick}</b>
              <small>{m.team}</small>
              <time dateTime={m.at} suppressHydrationWarning>
                {new Date(m.at).toLocaleString("es-ES", {
                  day: "numeric",
                  month: "short",
                  hour: "2-digit",
                  minute: "2-digit",
                })}
              </time>
            </header>
            <p>{m.body}</p>
          </article>
        ))}
      </div>
      {archived ? (
        <p className="chat-closed">
          Resultado oficial. Puedes consultar la conversación.
        </p>
      ) : (
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (sending.current || !text.trim()) return;
            sending.current = true;
            setBusy(true);
            setNotice("");
            try {
              request.current ||= crypto.randomUUID();
              const error = await postMessage(
                room.id,
                key,
                request.current,
                text,
              );
              if (error) setNotice(error);
              else {
                setText("");
                request.current = "";
                follow.current = true;
                setHistory(undefined);
              }
              setRevision((v) => v + 1);
            } catch {
              setNotice(
                "No se pudo confirmar el envío. Puedes volver a intentarlo.",
              );
            } finally {
              sending.current = false;
              setBusy(false);
            }
          }}
        >
          <label htmlFor="chat-body">Mensaje para ambos equipos</label>
          <div>
            <textarea
              id="chat-body"
              maxLength={800}
              required
              rows={2}
              value={text}
              disabled={busy}
              onChange={(e) => {
                request.current = "";
                setText(e.target.value);
              }}
            />
            <button
              type="submit"
              className="cta"
              disabled={busy || !text.trim()}
            >
              <Send size={17} />
              {busy ? "Enviando…" : "Enviar"}
            </button>
          </div>
        </form>
      )}
      <p role="status">{notice}</p>
    </section>
  );
}
