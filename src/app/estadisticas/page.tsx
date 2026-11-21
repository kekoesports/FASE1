import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import { visibleGames } from "@/components/site";
import { Shell } from "@/components/shell";
import { Container } from "@/components/ui";
export default async function StatsIndex({
  searchParams,
}: {
  searchParams: Promise<{ juego?: string }>;
}) {
  const { juego } = await searchParams;
  const gs = await visibleGames();
  if (juego) {
    if (!gs.some((g) => g.slug === juego)) notFound();
    redirect("/" + juego + "/estadisticas");
  }
  return (
    <Shell>
      <Container className="landing-wrap">
        <h1 className="display-title">Estadísticas por juego</h1>
        <div className="filter-row">
          {gs.map((g) => (
            <Link href={"/" + g.slug + "/estadisticas"} key={g.id}>
              {g.name} ↗
            </Link>
          ))}
        </div>
      </Container>
    </Shell>
  );
}
