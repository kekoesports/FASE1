import Link from "next/link";
import { creatorDirectory, memberChannels } from "@/lib/creator-directory";
import { Radio } from "lucide-react";
export async function CreatorDirectory({ club }: { club?: string }) {
  const entries = creatorDirectory.filter((c) => !club || c.club === club);
  const accounts = await memberChannels(club);
  if (!entries.length && !accounts.length) return null;
  return (
    <section aria-label="Creadores asociados">
      <h2>Creadores {club ? "del club" : "de los clubes"}</h2>
      <div className="creator-profiles">
        {entries.map((c) => (
          <Link key={c.slug} href={"/creadores/" + c.slug}>
            <Radio size={22} />
            <div>
              <strong>{c.name}</strong>
              <small>{c.clubName} · Twitch</small>
            </div>
            <span>↗</span>
          </Link>
        ))}
        {accounts.map((c) => (
          <Link key={c.id + "-" + c.club} href={"/creadores/miembro-" + c.id}>
            <Radio size={22} />
            <div>
              <strong>{c.name}</strong>
              <small>{c.clubName} · Canal verificado</small>
            </div>
            <span>↗</span>
          </Link>
        ))}
      </div>
    </section>
  );
}
