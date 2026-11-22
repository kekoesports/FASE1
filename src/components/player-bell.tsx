"use client";
import Link from "next/link";
import { Bell, Volume2, VolumeX } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { refreshInbox } from "@/app/cuenta/avisos";
import type { PlayerInbox } from "@/lib/player-inbox";
import { ping } from "./notification-tone";

export function PlayerBell({initial,player}:{initial:PlayerInbox;player:number}) {
  const [feed,setFeed]=useState(initial),[open,setOpen]=useState(false),[sound,setSound]=useState(false);
  const box=useRef<HTMLDivElement>(null), button=useRef<HTMLButtonElement>(null), audio=useRef<AudioContext|null>(null);
  const latest=useRef(initial.notes[0]?.id??0);
  const pref="fase1:avisos:sonido:"+player;
  useEffect(()=>{
    setSound(localStorage.getItem(pref)==="on");
    function unlock() {
      if(localStorage.getItem(pref)!=="on" || !window.AudioContext)return;
      audio.current??=new AudioContext();
      void audio.current.resume().catch(()=>{});
    }
    window.addEventListener("pointerdown",unlock);
    window.addEventListener("keydown",unlock);
    return ()=>{window.removeEventListener("pointerdown",unlock);window.removeEventListener("keydown",unlock);void audio.current?.close().catch(()=>{});audio.current=null;};
  },[pref]);
  useEffect(()=>{
    let active=true,busy=false;
    async function poll() {
      if(busy||document.hidden)return;
      busy=true;
      try {
        const next=await refreshInbox();
        if(!active || !next)return;
        if(next.notes.some(n=>n.unread && n.id>latest.current) && audio.current?.state==="running" && sound)ping(audio.current);
        latest.current=next.notes[0]?.id??latest.current;
        setFeed(next);
      } catch { /* Retry on the next poll. */ } finally {busy=false;}
    }
    const timer=setInterval(poll,10000);
    window.addEventListener("focus",poll);
    return ()=>{active=false;clearInterval(timer);window.removeEventListener("focus",poll);};
  },[sound]);
  useEffect(()=>{
    if(!open)return;
    const outside=(e:PointerEvent)=>{if(!box.current?.contains(e.target as Node))setOpen(false);};
    const escape=(e:KeyboardEvent)=>{if(e.key==="Escape"){setOpen(false);button.current?.focus();}};
    document.addEventListener("pointerdown",outside);document.addEventListener("keydown",escape);
    return ()=>{document.removeEventListener("pointerdown",outside);document.removeEventListener("keydown",escape);};
  },[open]);
  async function toggleSound() {
    if(!sound) {
      if(!window.AudioContext)return;
      audio.current??=new AudioContext();
      try {await audio.current.resume();ping(audio.current);} catch {return;}
    }
    localStorage.setItem(pref,sound?"off":"on");setSound(!sound);
  }
  return <div ref={box} className="player-bell">
    <button ref={button} type="button" aria-label={"Avisos, "+feed.unread+" sin leer"} aria-expanded={open} onClick={()=>setOpen(!open)}><Bell size={20}/>{feed.unread>0&&<b>{feed.unread>99?"99+":feed.unread}</b>}</button>
    {open && <section className="player-inbox" aria-label="Avisos de competición">
      <header><h2>Avisos</h2><button type="button" aria-pressed={sound} onClick={toggleSound}>{sound?<Volume2 size={16}/>:<VolumeX size={16}/>} {sound?"Silenciar":"Activar sonido"}</button></header>
      {feed.notes.length?<ul>{feed.notes.map(n=><li key={n.id}><Link href={n.href} onClick={()=>setOpen(false)}><strong>{n.unread?"● ":""}{n.title}</strong><span>{n.body}</span></Link></li>)}</ul>:<p>Todavía no tienes avisos.</p>}
      {feed.unread>0&&<button className="link" onClick={async()=>{const next=await refreshInbox(feed.notes[0]?.id);if(next)setFeed(next);}}>Marcar como leídos</button>}
    </section>}
  </div>;
}
