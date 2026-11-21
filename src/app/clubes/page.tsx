import Link from "next/link";
import { Shell } from "@/components/shell";
import { Container, SectionTitle, ClubBadge } from "@/components/ui";
import { allClubs } from "@/lib/queries";

export const dynamic = "force-dynamic";
export const metadata = { title: "Clubes" };

export default async function Clubes() {
  const cs = await allClubs();
  return (
    <Shell active="clubes">
      <Container className="flex flex-col gap-8 py-14">
        <SectionTitle as="h1" size="xl">Clubes</SectionTitle>
        <p className="m-0 text-muted">{cs.length} clubes, en orden alfabético.</p>
        <ul className="m-0 grid list-none gap-4 p-0 [grid-template-columns:repeat(auto-fit,minmax(min(260px,100%),1fr))]">
          {cs.map((c) => (
            <li key={c.id}><Link href={`/clubes/${c.slug}`} className="flex min-h-11 items-center gap-3.5 rounded-xl border border-line bg-surface p-4 no-underline hover:border-brand">
              <ClubBadge tag={c.tag} size={44} /><span className="font-semibold">{c.name}</span>
            </Link></li>
          ))}
        </ul>
      </Container>
    </Shell>
  );
}
