import { PlayerPortrait } from "@/components/player-portrait";
import Link from "next/link";
import { Shell } from "@/components/shell";
import { Container, SectionTitle, Card } from "@/components/ui";
import { searchPlayers } from "@/lib/queries";

export const dynamic = "force-dynamic";
export const metadata = { title: "Jugadores" };

export default async function Jugadores({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; pagina?: string }>;
}) {
  const sp = await searchParams,
    q = sp.q?.trim() ?? "";
  const page =
    sp.pagina && /^[1-9]\d{0,5}$/.test(sp.pagina) ? Number(sp.pagina) : 1;
  const size = 36,
    results = await searchPlayers(q, (page - 1) * size, size + 1),
    rows = results.slice(0, size);
  const url = (n: number) =>
    "/jugadores?" + new URLSearchParams({ q, pagina: String(n) });
  return (
    <Shell active="jugadores">
      <Container className="flex flex-col gap-8 py-14">
        <SectionTitle as="h1" size="xl">
          Jugadores
        </SectionTitle>
        <form role="search" className="flex max-w-[520px] gap-2">
          <label htmlFor="q" className="sr-only">
            Buscar por nick
          </label>
          <input
            id="q"
            name="q"
            defaultValue={q}
            placeholder="Buscar por nick"
            className="min-h-12 flex-1 rounded-lg border border-line bg-surface px-4 text-ink placeholder:text-muted"
          />
          <button className="min-h-12 rounded-lg bg-brand px-5 font-semibold text-on-brand">
            Buscar
          </button>
        </form>
        <ul className="m-0 grid list-none gap-3 p-0 [grid-template-columns:repeat(auto-fill,minmax(min(240px,100%),1fr))]">
          {rows.map((r) => (
            <li key={r.p.id}>
              <Card className="flex items-center gap-3 p-4">
                <PlayerPortrait
                  nick={r.p.nick}
                  src={r.p.avatarConsent && !r.p.isMinor ? r.p.portrait : null}
                />
                <div className="flex min-w-0 flex-col">
                  <Link
                    href={`/jugadores/${encodeURIComponent(r.p.nick)}`}
                    className="truncate font-semibold no-underline hover:underline"
                  >
                    {r.p.nick}
                  </Link>
                  <span className="text-[13px] text-muted">
                    {!r.p.isMinor && r.g?.name}
                    {r.titles
                      ? ` · ${r.titles} ${r.titles === 1 ? "título" : "títulos"}`
                      : ""}
                  </span>
                </div>
              </Card>
            </li>
          ))}
        </ul>
        {!rows.length && <p>No hay jugadores en esta página.</p>}
        {(page > 1 || results.length > size) && (
          <nav aria-label="Páginas de jugadores" className="demo-actions">
            {page > 1 && <Link href={url(page - 1)}>← Anterior</Link>}
            <span>Página {page}</span>
            {results.length > size && (
              <Link href={url(page + 1)}>Siguiente ↗</Link>
            )}
          </nav>
        )}
      </Container>
    </Shell>
  );
}
