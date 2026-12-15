import {seedClubEdition} from "./demo-clubes-portada";
import {seedClosedPilot} from "./demo-piloto-cerrado";
import {seedCommunity} from "./demo-comunidad";
import {seedDemoNews} from "./demo-noticias";
import {seedDemoProfiles} from "./demo-perfiles";
import {seedSponsorCampaigns} from "./demo-patrocinadores";
import {syncPatches} from "../src/lib/patches";
import {seedJornadas} from "./demo-jornadas";
import { seedInvitational,seedFinalRoom } from "./demo-invitacional";
import { seedCircuitShowcase } from "./demo-circuitos";
import { latestSheets, recordMaps, type PlayedMap } from "../src/lib/map-sheets";
import { existsSync, renameSync, mkdirSync } from "node:fs";
import { randomUUID } from "node:crypto";
import { spawn } from "node:child_process";
import { createRequire } from "node:module";
import { and, eq } from "drizzle-orm";
import { createDb, type DB } from "../src/db";
import * as s from "../src/db/schema";
import {
  previewDatabase,
  previewRoles,
  previewPassword,
} from "../src/lib/creator-demo";
import { hashPassword } from "../src/lib/password";
import {
  registerClub,
  freezeRosters,
  generateBracket,
  checkIn,
  reportResult,
} from "../src/lib/competition";
import { runMigrations } from "./migrate";

async function seedCup(db: DB) {
  const day = 86400000,
    now = Date.now();
  const [cs, val, lol] = await db
    .insert(s.games)
    .values([
      {
        slug: "counter-strike-2",
        name: "Counter-Strike 2",
        short: "CS2",
        accent: "#ffbd74",
        sort: 3,
      },
      {
        slug: "valorant",
        name: "VALORANT",
        short: "VAL",
        accent: "#ff667e",
        sort: 1,
      },
      {
        slug: "league-of-legends",
        name: "League of Legends",
        short: "LOL",
        accent: "#b597ff",
        sort: 2,
      },
    ])
    .returning();
  await db.insert(s.trophyTypes).values([
    { code: "open_champion", name: "Campeón de Open", tier: "gold" },
    { code: "open_finalist", name: "Finalista de Open", tier: "silver" },
  ]);
  const passwordHash = hashPassword(previewPassword);
  const [admin, creator, applicant, captain, academyCaptain] = await db
    .insert(s.users)
    .values([
      { email: previewRoles.organizacion.email, role: "admin", passwordHash },
      ...["creadora", "canal", "capitan", "academia"].map((k) => ({
        email: previewRoles[k as keyof typeof previewRoles].email,
        passwordHash,
      })),
    ])
    .returning();
  await db.insert(s.players).values([
    { userId: creator.id, nick: "Vega Live", mainGameId: cs.id },
    { userId: applicant.id, nick: "Pulso Live", mainGameId: cs.id },
  ]);
  await db.insert(s.creatorProfiles).values([
    {
      userId: creator.id,
      channel: "https://vega.example.test",
      followers: 18600,
      proposal: "Copa Órbita de Counter-Strike 2 para cuatro quintetos.",
      status: "approved",
    },
    {
      userId: applicant.id,
      channel: "https://pulso.example.test",
      followers: 7200,
      proposal: "Un open de CS2 con semifinales y final en directo.",
      status: "pending",
    },
  ]);
  const teams = await db
    .insert(s.clubs)
    .values(
      [
        ["KORVAX", "korvax", "KVX"],
        ["Melilla Titans", "melilla-titans", "MT"],
        ["Oxygen Gaming", "oxygen-gaming", "OXY"],
        ["Atlas Five", "atlas-five", "AT5"],
      ].map(([name, slug, tag], i) => ({
        name,
        slug,
        tag,
        partner: i < 3,
        admission: "approved",
        application: "Presentamos cinco titulares para el circuito de CS2.",
      })),
    )
    .returning();
  await db.insert(s.auditLog).values([
    {
      actorId: admin.id,
      action: "application_approved",
      entity: "creator",
      entityId: creator.id,
    },
    {
      actorId: admin.id,
      action: "application_approved",
      entity: "club",
      entityId: teams[0].id,
    },
  ]);
  for (const [i, club] of teams.entries()) {
    const players = await db
      .insert(s.players)
      .values(
        ["Pulse", "Rift", "Echo", "Nova", "Flux"].map((nick, j) => ({
          nick: club.tag + "_" + nick,
          mainGameId: cs.id,
          userId: i === 0 && j === 0 ? captain.id : null,
        })),
      )
      .returning();
    await db.insert(s.clubMembers).values(
      players.map((p, j) => ({
        clubId: club.id,
        playerId: p.id,
        gameId: cs.id,
        role: j === 0 ? ("captain" as const) : ("player" as const),
      })),
    );
  }
  const [academy] = await db
    .insert(s.clubs)
    .values({ name: "Atlas Academy", slug: "atlas-academy", tag: "ACA" })
    .returning();
  const academyPlayers = await db
    .insert(s.players)
    .values(
      ["Vela", "Senda", "Tajo", "Luz", "Nox"].map((nick, i) => ({
        nick: "ACA_" + nick,
        mainGameId: cs.id,
        userId: i === 0 ? academyCaptain.id : null,
      })),
    )
    .returning();
  await db.insert(s.clubMembers).values(
    academyPlayers.map((p, i) => ({
      clubId: academy.id,
      playerId: p.id,
      gameId: cs.id,
      role: i === 0 ? ("captain" as const) : ("player" as const),
    })),
  );
  const [rule] = await db
    .insert(s.rules)
    .values({
      gameId: cs.id,
      version: "Órbita 1",
      effectiveAt: new Date(now - 8 * day),
      status: "published",
      sections: [
        {
          title: "Formato",
          body: "Cuatro quintetos. Semifinales y final al mejor de tres mapas. Los dos capitanes validan el marcador.",
        },
      ],
    })
    .returning();
  const [cup] = await db
    .insert(s.tournaments)
    .values(
      [
        ["Copa Órbita", "copa-orbita", -1],
        ["Copa Órbita II", "copa-orbita-ii", 14],
      ].map(([name, slug, delta]) => ({
        name: String(name),
        slug: String(slug),
        gameId: cs.id,
        rulesId: rule.id,
        creatorId: creator.id,
        points: {},
        startsAt: new Date(now + Number(delta) * day),
        registrationClosesAt: new Date(now + (Number(delta) - 1) * day),
        checkinClosesAt: new Date(now + Number(delta) * day - 1800000),
        slots: 4,
        status: "registration" as const,
        bestOf: 3,
      })),
    )
    .returning();
  for (const club of teams)
    await registerClub(db, {
      tournamentId: cup.id,
      clubId: club.id,
      now: new Date(now - 3 * day),
    });
  await freezeRosters(db, cup.id, cup.registrationClosesAt);
  const regs = await db
    .select()
    .from(s.registrations)
    .where(eq(s.registrations.tournamentId, cup.id));
  for (const row of regs)
    await checkIn(db, {
      registrationId: row.id,
      at: new Date(+cup.checkinClosesAt - 60000),
    });
  await generateBracket(db, cup.id, {at:new Date(cup.checkinClosesAt.getTime()+1)});
  for (const round of [1, 2]) {
    const ms = await db
      .select()
      .from(s.matches)
      .where(
        and(eq(s.matches.tournamentId, cup.id), eq(s.matches.round, round)),
      )
      .orderBy(s.matches.position);
    for (const m of ms) {
      const a = regs.find((r) => r.id === m.regAId)!,
        b = regs.find((r) => r.id === m.regBId)!;
      const winA =
        teams.findIndex((c) => c.id === a.clubId) <
        teams.findIndex((c) => c.id === b.clubId);
      const lost = round === 2 || m.position === 1 ? 1 : 0;
      for (const clubId of [a.clubId, b.clubId])
        await reportResult(db, {
          matchId: m.id,
          clubId,
          scoreA: winA ? 2 : lost,
          scoreB: winA ? lost : 2,
        });
    }
  }
  await db.insert(s.sponsors).values(
    [
      "home",
      "counter-strike-2/copa-orbita",
      "counter-strike-2/copa-orbita-ii",
    ].map((placement) => ({
      name: "SOCIALPRO",
      url: "/demo/creadores#patrocinio",
      tier: "principal" as const,
      category: "general",
      placement,
    })),
  );
  const stories = [
    [
      "korvax-levanta-la-copa",
      "KORVAX levanta la Copa Órbita",
      "El quinteto cierra la final con un 2–1.",
      "La primera Copa Órbita termina con KORVAX levantando el título. Puedes consultar cada cruce y su marcador en el cuadro del torneo.",
      cs.id,
    ],
    [
      "proxima-orbita",
      "Copa Órbita II abre sus cuatro plazas",
      "Vega Live vuelve a convocar a los clubes de CS2.",
      "Los capitanes de clubes admitidos ya pueden presentar cinco titulares. El check-in abrirá al cerrar las inscripciones.",
      cs.id,
    ],
    [
      "melilla-titans",
      "Melilla Titans llega a la final",
      "El club partner firma el subcampeonato de la primera edición.",
      "Tras imponerse en semifinales, Melilla Titans se enfrentó a KORVAX en una final decidida en el tercer mapa.",
      cs.id,
    ],
    [
      "oxygen-gaming",
      "Oxygen Gaming debuta en la Órbita",
      "Cinco titulares representan al club en la edición inaugural.",
      "El quinteto entró en el cuadro de semifinales tras confirmar su asistencia. Su ficha recoge la plantilla que disputó la copa.",
      cs.id,
    ],
    [
      "cantera-valorant",
      "VALORANT prepara la convocatoria de clubes",
      "Los capitanes ya pueden presentar su proyecto.",
      "La solicitud recoge la presentación del club. Una vez admitido, el equipo podrá elegir sus cinco titulares para el próximo torneo.",
      val.id,
    ],
    [
      "liga-clubes-lol",
      "Cómo preparar tu quinteto de LoL",
      "Del primer código de invitación a la alineación.",
      "Presenta el club y, tras su admisión, invita a los jugadores desde Mi equipo. El capitán confirma la alineación cuando se abre un Open.",
      lol.id,
    ],
  ] as const;
  await db.insert(s.news).values(
    stories.map(([slug, title, excerpt, body, gameId], i) => ({
      slug,
      title,
      excerpt,
      body,
      gameId,
      authorId: admin.id,
      publishAt: new Date(now - i * 3600000),
      status: "published" as const,
    })),
  );
  await db.insert(s.homeBanners).values({
    title: "La final de Copa Órbita",
    description: "Revive los cruces y el título de KORVAX.",
    label: "Ver la final",
    href: "/counter-strike-2/torneos/copa-orbita",
    artwork: "/arena.webp",
    sort: 20,
  });
}
async function seedPartnerExamples(db: DB) {
  await db.transaction(async (tx) => {
    await tx.update(s.news).set({body:"Presenta el club y, tras su admisión, invita a los jugadores desde Mi equipo. El capitán confirma la alineación cuando se abre un Open."}).where(and(eq(s.news.slug,"liga-clubes-lol"),eq(s.news.body,"Crea el club, comparte el código con tu plantilla y presenta la solicitud en Mi equipo. El capitán confirma la alineación cuando se abre un Open.")));
    const [installed] = await tx
      .select({ id: s.sponsors.id })
      .from(s.sponsors)
      .where(eq(s.sponsors.name, "ClipHub"));
    if (installed) {
      await tx.update(s.sponsors).set({name:"Ayuntamiento de Melilla",url:"/contacto?interes=Melilla#marcas",headline:"El esports se juega en Melilla.",description:"Ejemplo de colaboración institucional con el circuito amateur.",creative:"city"}).where(and(eq(s.sponsors.name,"Nodo Arena"),eq(s.sponsors.url,"/contacto?interes=Servidores#marcas")));
      return;
    }
    await tx
      .update(s.sponsors)
      .set({
        headline: "Marcas que buscan talento.",
        description:
          "SOCIALPRO conecta marcas de gaming con creadores de contenido y jugadores profesionales.",
        creative: "studio",
        url: "https://socialpro.es/",
      })
      .where(
        and(eq(s.sponsors.placement, "home"), eq(s.sponsors.name, "SOCIALPRO")),
      );
    await tx.insert(s.sponsors).values([
      {
        name: "ClipHub",
        url: "/contacto?interes=ClipHub#marcas",
        placement: "home",
        sort: 15,
        headline: "La jugada que merece un clip.",
        description: "ClipHub, la herramienta de vídeo de nuestra comunidad.",
        creative: "video",
      },
      {
        name: "Ayuntamiento de Melilla",
        url: "/contacto?interes=Melilla#marcas",
        placement: "home",
        sort: 20,
        headline: "El esports se juega en Melilla.",
        description:
          "Ejemplo de colaboración institucional con el circuito amateur.",
        creative: "city",
      },
    ]);
    const nicks = [
      "KVX_Echo",
      "KVX_Flux",
      "KVX_Nova",
      "KVX_Pulse",
      "KVX_Rift",
      "MT_Echo",
    ];
    for (const [i, nick] of nicks.entries()) {
      await tx
        .update(s.players)
        .set({
          portrait: "/avatares/demo-" + (i + 1) + ".webp",
          avatarConsent: true,
        })
        .where(and(eq(s.players.nick, nick), eq(s.players.isMinor, false)));
    }
  });
}

async function seedMapExamples(db:DB){
 const [org]=await db.select({id:s.users.id}).from(s.users).where(eq(s.users.email,previewRoles.organizacion.email));
 const rows=await db.select({m:s.matches}).from(s.matches).innerJoin(s.tournaments,eq(s.matches.tournamentId,s.tournaments.id)).where(and(eq(s.tournaments.slug,"copa-orbita"),eq(s.matches.status,"official")));
 const acts=await latestSheets(db,rows.map(r=>r.m.id));
 for(const {m} of rows){const act=acts.find(a=>a.matchId===m.id);
 if(!org||!act||act.mapSheet||act.actorId!==null||act.reason!=="Confirmado por ambos capitanes")continue;
 const winner=act.scoreA>act.scoreB?"A":"B",loser=winner==="A"?"B":"A",n=act.scoreA+act.scoreB;
 const names=m.round===2?["Mirage","Nuke","Inferno"]:m.position===0?["Mirage","Ancient","Anubis"]:["Nuke","Ancient","Inferno"];
 const maps:PlayedMap[]=names.slice(0,n).map((name,i)=>({name,pick:i===2?"decider":i===0?"A":"B",winner:i===1&&n===3?loser:winner}));
 await recordMaps(db,m.id,act.id,org.id,maps);
 }}
async function seedChatExhibition(db: DB) {
  await db.transaction(async tx=>{
    const slug="showmatch-orbita";
    const [existing]=await tx.select({id:s.tournaments.id}).from(s.tournaments).where(eq(s.tournaments.slug,slug));
    if(existing)return;
    const [cup]=await tx.select().from(s.tournaments).where(eq(s.tournaments.slug,"copa-orbita"));
    const [final]=await tx.select().from(s.matches).where(and(eq(s.matches.tournamentId,cup.id),eq(s.matches.round,2)));
    if(!final?.regAId||!final.regBId)throw Error("La exhibición necesita los dos finalistas de la demo.");
    const now=Date.now(),passwordHash=hashPassword(previewPassword);
    for(const [nick,email] of [["KVX_Rift",previewRoles.korvaxJugador.email],["MT_Echo",previewRoles.melillaJugador.email]]){
      const [user]=await tx.insert(s.users).values({email,passwordHash}).returning();
      await tx.update(s.players).set({userId:user.id}).where(eq(s.players.nick,nick));
    }
    const [show]=await tx.insert(s.tournaments).values({gameId:cup.gameId,slug,name:"Showmatch Órbita",creatorId:cup.creatorId,slots:2,points:{},bestOf:3,status:"live",startsAt:new Date(now),checkinClosesAt:new Date(now-60000),registrationClosesAt:new Date(now-3600000)}).returning();
    const regIds:number[]=[];
    for(const [i,id] of [final.regAId,final.regBId].entries()){
      const [original]=await tx.select().from(s.registrations).where(eq(s.registrations.id,id));
      const roster=await tx.select().from(s.registrationRoster).where(eq(s.registrationRoster.registrationId,id));
      const [reg]=await tx.insert(s.registrations).values({tournamentId:show.id,clubId:original.clubId,status:"checked_in",seed:i+1,starterIds:original.starterIds,rosterFrozenAt:new Date(now-3600000),checkedInAt:new Date(now-120000)}).returning();
      await tx.insert(s.registrationRoster).values(roster.map(r=>({registrationId:reg.id,playerId:r.playerId,role:r.role})));
      regIds.push(reg.id);
    }
    const [match]=await tx.insert(s.matches).values({tournamentId:show.id,regAId:regIds[0],regBId:regIds[1],round:1,position:0,status:"live",bestOf:3,scheduledAt:show.startsAt}).returning();
    for(const [nick,body] of [["KVX_Rift","Estamos los cinco en sala. ¿Listos para el primer mapa?"],["MT_Echo","Melilla lista. Podemos empezar cuando confirme el árbitro."]]){
      const [author]=await tx.select({player:s.players.id,club:s.clubs.id}).from(s.players).innerJoin(s.clubMembers,eq(s.clubMembers.playerId,s.players.id)).innerJoin(s.clubs,eq(s.clubs.id,s.clubMembers.clubId)).where(eq(s.players.nick,nick));
      await tx.insert(s.matchMessages).values({matchId:match.id,regAId:regIds[0],regBId:regIds[1],authorId:author.player,clubId:author.club,requestId:randomUUID(),body});
    }
  });
}
async function seedOxygenCaptain(db:DB) {
  await db.transaction(async tx=>{
    const email=previewRoles.oxygenLol.email;
    const [player]=await tx.select().from(s.players).where(eq(s.players.nick,"OXY_Junco"));
    if(!player || player.userId) return;
    await tx.insert(s.users).values({email,passwordHash:hashPassword(previewPassword)}).onConflictDoNothing();
    const [user]=await tx.select().from(s.users).where(eq(s.users.email,email));
    await tx.update(s.players).set({userId:user.id}).where(eq(s.players.id,player.id));
  });
}
async function seedCoaches(db:DB) {
  await seedOxygenCaptain(db);
  await db.transaction(async tx=>{
    const [g]=await tx.select().from(s.games).where(eq(s.games.slug,"valorant"));
    const [club]=await tx.select().from(s.clubs).where(eq(s.clubs.slug,"oxygen-gaming"));
    for(const [nick,email] of [["OXY_Faro",previewRoles.coachFaro.email],["OXY_Norte",previewRoles.coachNorte.email]]){
      let [p]=await tx.select().from(s.players).where(eq(s.players.nick,nick));
      if(!p){
        [p]=await tx.insert(s.players).values({nick,mainGameId:g.id}).returning();
        await tx.insert(s.clubMembers).values({clubId:club.id,gameId:g.id,playerId:p.id});
      }
      if(!p.userId){
        await tx.insert(s.users).values({email,passwordHash:hashPassword(previewPassword)}).onConflictDoNothing();
        const [u]=await tx.select().from(s.users).where(eq(s.users.email,email));
        await tx.update(s.players).set({userId:u.id}).where(eq(s.players.id,p.id));
      }
    }
  });
}
const directory = previewDatabase.slice("pglite:".length);
mkdirSync("./.data", { recursive: true });
if (!existsSync(directory)) {
  const staging = directory + "-" + randomUUID();
  const db = createDb("pglite:" + staging);
  try {
    await runMigrations(db);
    await seedCup(db);
    await seedPartnerExamples(db);
    await seedMapExamples(db);
    await seedChatExhibition(db);
    await seedCircuitShowcase(db);
    await seedInvitational(db);
    await seedFinalRoom(db);
    await seedJornadas(db);
    await seedCommunity(db);
    await seedClosedPilot(db);
    await seedCoaches(db);
    await seedDemoNews(db);
    await seedDemoProfiles(db);
    await seedSponsorCampaigns(db);
    await seedClubEdition(db);
    console.log("Notas oficiales",await syncPatches(db));
  } finally {
    await db.$client.end();
  }
  renameSync(staging, directory);
} else {
  const db = createDb(previewDatabase);
  try {
    await runMigrations(db);
    await seedPartnerExamples(db);
    await seedMapExamples(db);
    await seedChatExhibition(db);
    await seedCircuitShowcase(db);
    await seedInvitational(db);
    await seedFinalRoom(db);
    await seedJornadas(db);
    await seedCommunity(db);
    await seedClosedPilot(db);
    await seedCoaches(db);
    await seedDemoNews(db);
    await seedDemoProfiles(db);
    await seedSponsorCampaigns(db);
    await seedClubEdition(db);
    console.log("Notas oficiales",await syncPatches(db));
  } finally {
    await db.$client.end();
  }
}
const req = createRequire(import.meta.url);
const child = spawn(
  process.execPath,
  [req.resolve("next/dist/bin/next"), "start", "-H", "127.0.0.1", "-p", "3001"],
  {
    stdio: "inherit",
    env: {
      ...process.env,
      DATABASE_URL: previewDatabase,
      FASE1_DEMO: "1",
      FASE1_CREATOR_DEMO: "1",
    },
  },
);
process.on("SIGINT", () => child.kill());
process.on("SIGTERM", () => child.kill());
child.on("exit", (code) => {
  process.exitCode = code ?? 0;
});
