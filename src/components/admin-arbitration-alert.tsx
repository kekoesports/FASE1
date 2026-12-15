"use client";
import Link from "next/link";
import {useEffect,useRef,useState} from "react";

type Alert = {id:number;title:string;club:string;matchId?:number};
export function AdminArbitrationAlert({userId}:{userId:number}) {
  const [pending,setPending]=useState<Alert[]>([]);
  const [sound,setSound]=useState(false);
  const audio=useRef<AudioContext|null>(null);
  const key="fase1-arbitraje:"+userId;
  useEffect(()=>{
    let active=true;
    const announced=new Set<number>();
    async function poll(){
      try {
        const res=await fetch("/api/admin/reclamaciones",{cache:"no-store"});
        if(!res.ok || !active)return;
        const rows:Alert[]=await res.json();
        if(!active)return;
        const visible=rows.filter(r=>!sessionStorage.getItem(key+":"+r.id));
        setPending(visible);
        if(visible.some(r=>!announced.has(r.id)) && audio.current?.state==="running"){
          const ctx=audio.current, tone=ctx.createOscillator(),gain=ctx.createGain();
          gain.gain.value=0.06;tone.frequency.value=660;tone.connect(gain);gain.connect(ctx.destination);tone.start();tone.stop(ctx.currentTime+0.15);
        }
        visible.forEach(r=>announced.add(r.id));
      } catch { /* Reintentar en la siguiente consulta. */ }
    }
    void poll();
    const timer=setInterval(poll,15000);
    return ()=>{active=false;clearInterval(timer);};
  },[key]);
  async function toggle(){
    if(sound){await audio.current?.suspend();setSound(false);return;}
    const ctx=audio.current??new AudioContext();audio.current=ctx;await ctx.resume();setSound(true);
  }
  const first=pending[0];
  return <><button className="link text-sm" aria-pressed={sound} onClick={toggle}>Sonido de arbitraje · {sound?"activo":"activar"}</button>
    {first && <aside role="status" className="fixed bottom-5 right-5 z-50 max-w-[min(24rem,90vw)] rounded-xl border border-warn bg-surface-2 p-4 shadow-xl">
      <strong>{first.matchId?"Incidencia urgente de Akros":"Reclamación pendiente de arbitraje"}</strong><p>{first.club} · {first.title}</p>
      <Link className="link" href={first.matchId?"/partidos/"+first.matchId+"#akros":"/admin/partidos#reclamacion-"+first.id}>{first.matchId?"Revisar sala":"Revisar reclamación"}</Link>
      <button className="ml-4 underline" onClick={()=>{sessionStorage.setItem(key+":"+first.id,"1");setPending(p=>p.filter(r=>r.id!==first.id));}}>Ocultar aviso</button>
    </aside>}</>;
}
