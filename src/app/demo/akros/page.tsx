import { Shell } from "@/components/shell";
import { Container } from "@/components/ui";
import { AkrosRoom } from "@/components/akros-room";
export const dynamic="force-dynamic";
export default function Page(){return <Shell><Container className="grid gap-4 py-8"><AkrosRoom/></Container></Shell>}
