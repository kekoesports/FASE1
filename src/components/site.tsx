import { connection } from "next/server";
import {operatorFields} from "@/lib/operator";
import {admitted} from "@/lib/membership";
import { SupportDesk } from "./support-desk";
import { isCreatorDemo } from "@/lib/creator-demo";
import Link from "next/link";
import { and, asc, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { clubs, games } from "@/db/schema";
import { currentUser } from "@/lib/auth";
import { can } from "@/lib/permissions";
import { ClubBadge, Container, Logo, DemoNote } from "./ui";
import { MainNavigation } from "./main-navigation";
import { PlayerBell } from "./player-bell";
import { playerInbox } from "@/lib/player-inbox";

export async function visibleGames() {
  return getDb()
    .select()
    .from(games)
    .where(eq(games.visible, true))
    .orderBy(asc(games.sort));
}

export async function Header() {
  await connection();
  const [games, user] = await Promise.all([visibleGames(), currentUser()]);
  const [member,inbox]=await Promise.all([user?admitted(getDb(),user.id):false,user?.player?playerInbox(user.player.id):null]);
  return (
    <><MainNavigation member={member}
      profile={user?.player?"/jugadores/"+encodeURIComponent(user.player.nick):undefined}
      alerts={user?.player && inbox && <PlayerBell key={user.player.id} player={user.player.id} initial={inbox}/>}
      games={games.map(({ name, short, slug, accent }) => ({
        name,
        short,
        slug,
        accent,
      }))}
      account={user ? (user.player?.nick ?? "Mi cuenta") : null}
      avatar={user ? { nick: user.player?.nick ?? "miembro-" + user.id,
        src: user.player?.avatarConsent && !user.player.isMinor ? user.player.portrait : null } : null}
      panel={!!user && can(user.role, "panel.access")}
    /><SupportDesk key={user?.id??0} guest={!user} staff={!!user&&can(user.role,"disputes.resolve")}/></>
  );
}

export async function Footer() {
  await connection();
  const [gs, partners] = await Promise.all([
    visibleGames(),
    getDb().select({ name: clubs.name, slug: clubs.slug, tag: clubs.tag }).from(clubs)
      .where(and(eq(clubs.admission, "approved"), eq(clubs.partner, true)))
      .orderBy(asc(clubs.name), asc(clubs.id)).limit(6),
  ]);
  const groups = [
    { title: "Circuitos", items: gs.map((g) => [g.name, "/" + g.slug]) },
    {
      title: "Comunidad",
      items: [
        ["Clubes", "/clubes"],
        ["Jugadores", "/jugadores"],
        ["Organizar como creador", "/creadores"],
        ["Noticias", "/noticias"],
        ["Trabaja con nosotros", "/contacto?tipo=trabajo"],
        ["Enviar feedback", "/contacto?tipo=feedback"],
      ],
    },
    {
      title: "Organización",
      items: [
        ["Normativa general", "/normativa-general"],
        ["Código de convivencia", "/convivencia"],
        ["Qué es FASE1 y cómo participar", "/sobre-nosotros"],
        ["Media kit de emisión","/media-kit"],
        ["Partners y patrocinadores","/partners"],["Patrocinar el circuito", "/contacto?tipo=patrocinio#marcas"],
        ["Contacto", "/contacto"],
      ],
    },
  ];
  return (
    <footer className="circuit-footer">
      <Container>
        <div className="footer-main">
          <div className="footer-brand">
            <Logo />
            <p>Competición por equipos.</p>
            <Link href="/equipo" className="link">
              Entra con tu equipo ↗
            </Link>
            {partners.length > 0 && (
              <nav className="footer-partners" id="clubes-partners" aria-label="Clubes partners">
                <h2>Clubes partners</h2>
                <ul>
                  {partners.map((club) => (
                    <li key={club.slug}>
                      <Link href={"/clubes/" + club.slug} aria-label={club.name} title={club.name}>
                        <ClubBadge slug={club.slug} tag={club.tag} size={34} />
                      </Link>
                    </li>
                  ))}
                </ul>
                <Link href="/clubes" className="link">Ver todos los clubes ↗</Link>
              </nav>
            )}
          </div>
          {groups.map((g) => (
            <nav aria-label={g.title + " en el pie"} key={g.title}>
              <h2>{g.title}</h2>
              {g.items.map(([label, url]) => (
                <Link href={url} key={url}>
                  {label}
                </Link>
              ))}
            </nav>
          ))}
        </div>
        <div className="footer-base">
          <span>FASE1 · Circuito de esports{operatorFields().filter(x=>x.value).map(x=><span key={x.label}> · {x.label}: {x.value}</span>)}</span>
          <nav className="footer-legal" aria-label="Información legal">
            <Link href="/privacidad">Privacidad</Link>
            <Link href="/cookies">Cookies</Link>
            <Link href="/aviso-legal">Aviso legal</Link>
          </nav>
          {isCreatorDemo() ? (
            <Link href="/demo">Recorrido de demostración ↗</Link>
          ) : (
            <DemoNote />
          )}
          <a href="#contenido">Volver arriba ↑</a>
        </div>
      </Container>
    </footer>
  );
}
