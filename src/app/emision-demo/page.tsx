import { Shell } from "@/components/shell";
import { Container } from "@/components/ui";
import { notFound } from "next/navigation";
import { isCreatorDemo } from "@/lib/creator-demo";
export const metadata = {
  title: "Canal de demostración",
  robots: { index: false },
};
export const dynamic = "force-dynamic";
export default function Demo() {
  if (!isCreatorDemo()) notFound();
  return (
    <Shell>
      <Container className="landing-wrap">
        <h1>Cabina de FASE1</h1>
        <video
          controls
          autoPlay
          muted
          loop
          playsInline
          width="960"
          poster="/arena.webp"
          src="/media-kit/cabecera.mp4"
        />
        <p>Señal de ejemplo local · cabecera para retransmisiones de clubes.</p>
      </Container>
    </Shell>
  );
}
