import { notFound } from "next/navigation";
import { isCreatorDemo } from "@/lib/creator-demo";
import { Shell } from "@/components/shell";
import { Container, SectionTitle } from "@/components/ui";
import { TrophyCabinet, type CabinetItem } from "@/components/trophy-cabinet";

export const dynamic="force-dynamic";
export const metadata={title:"Vitrina de prueba",robots:{index:false,follow:false}};
export default function DemoVitrina(){
  if(!isCreatorDemo()) notFound();
  const names=["Órbita","Horizonte","Bruma","Prisma","Umbral","Arena","Eclipse","Aurora","Fénix","Faro"];
  const games=["VALORANT","League of Legends","Counter-Strike 2","Rocket League"];
  const items:CabinetItem[]=Array.from({length:100},(_,i)=>({id:i+1,edition:i+1,
    name:"Copa "+names[i%10]+" · Edición "+(Math.floor(i/10)+1), tier:i%3===0?"silver":"gold",
    detail:games[i%4]+" · Torneo de ejemplo"}));
  return <Shell><Container className="py-12"><SectionTitle as="h1">Vitrina de prueba</SectionTitle>
    <p className="mb-6">100 ediciones ficticias para explorar la colección.</p><TrophyCabinet items={items}/></Container></Shell>;
}
