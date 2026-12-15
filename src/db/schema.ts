import { sql } from "drizzle-orm";
import {
  pgTable, serial, integer, text, boolean, timestamp, jsonb, pgEnum,
  primaryKey, uniqueIndex, index, varchar, date,
} from "drizzle-orm/pg-core";

// ── Enumeraciones ───────────────────────────────────────────────
export const userRole = pgEnum("user_role", ["admin", "staff", "player"]);
export const memberRole = pgEnum("member_role", ["captain", "player"]);
export const tournamentStatus = pgEnum("tournament_status", ["draft", "registration", "checkin", "live", "finished"]);
export const registrationStatus = pgEnum("registration_status", ["registered", "checked_in", "withdrawn", "no_show", "early_closed"]);
export const rosterRole = pgEnum("roster_role", ["starter", "sub"]);
export const matchStatus = pgEnum("match_status", ["pending", "scheduled", "live", "review", "official"]);
export const proposalSource = pgEnum("proposal_source", ["captain", "callback", "referee"]);
export const proposalStatus = pgEnum("proposal_status", ["pending", "accepted", "rejected", "superseded", "ignored"]);
export const disputeStatus = pgEnum("dispute_status", ["open", "resolved"]);
export const trophyTier = pgEnum("trophy_tier", ["gold", "silver", "season"]);
export const newsStatus = pgEnum("news_status", ["draft", "scheduled", "published"]);
export const sponsorTier = pgEnum("sponsor_tier", ["principal", "colaborador"]);
export const rulesStatus = pgEnum("rules_status", ["draft", "published"]);

const ts = (name: string) => timestamp(name, { withTimezone: true, mode: "date" });

// ── Cuentas ─────────────────────────────────────────────────────
export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  email: varchar("email", { length: 200 }).notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  loginWindow: ts("login_window"),
  loginAttempts: integer("login_attempts").notNull().default(0),
  role: userRole("role").notNull().default("player"),
  createdAt: ts("created_at").notNull().defaultNow(),
});

export const sessions = pgTable("sessions", {
  id: text("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  expiresAt: ts("expires_at").notNull(),
});

// ── Juegos, clubes y jugadores ──────────────────────────────────
export const games = pgTable("games", {
  benchLimit:integer("bench_limit").notNull().default(2),
  id: serial("id").primaryKey(),
  slug: varchar("slug", { length: 40 }).notNull().unique(),
  name: text("name").notNull(),
  short: varchar("short", { length: 8 }).notNull(),
  accent: varchar("accent", { length: 9 }).notNull(),
  visible: boolean("visible").notNull().default(true),
  sort: integer("sort").notNull().default(0),
});

export const players = pgTable("players", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").unique().references(() => users.id, { onDelete: "set null" }),
  nick: varchar("nick", { length: 40 }).notNull().unique(),
  mainGameId: integer("main_game_id").references(() => games.id),
  // Datos privados: nunca se exponen en páginas públicas
  realName: text("real_name"),
  isMinor: boolean("is_minor").notNull().default(false),
  portrait: text("portrait"),
  avatarConsent: boolean("avatar_consent").notNull().default(false),
  createdAt: ts("created_at").notNull().defaultNow(),
});

export const clubs = pgTable("clubs", {
  id: serial("id").primaryKey(),
  slug: varchar("slug", { length: 60 }).notNull().unique(),
  name: text("name").notNull(),
  foundedOn: date("founded_on"),
  admission: text("admission").notNull().default("new"),
  application: text("application"),
  showcase: jsonb("showcase").$type<{history:string;sponsors:string[];social:string;video:string}>(),
  partner: boolean("partner").notNull().default(false),
  tag: varchar("tag", { length: 5 }).notNull(),
  createdAt: ts("created_at").notNull().defaultNow(),
});

export const clubAgreements = pgTable("club_agreements", {
  id: serial("id").primaryKey(),
  clubId: integer("club_id").notNull().references(() => clubs.id),
  signerId: integer("signer_id").notNull().references(() => users.id),
  signerName: text("signer_name").notNull(),
  documentHash: text("document_hash").notNull(),
  version: text("version").notNull(),
  declaration: text("declaration").notNull(),
  signedAt: ts("signed_at").notNull().defaultNow(),
}, t => [uniqueIndex("club_agreements_version").on(t.clubId,t.documentHash)]);

export const clubApplicants = pgTable("club_applicants", {
  clubId: integer("club_id").primaryKey().references(()=>clubs.id),
  userId: integer("user_id").notNull().unique().references(()=>users.id),
  gameId: integer("game_id").notNull().references(()=>games.id),
  nick: varchar("nick",{length:40}).notNull().unique(),
  minor: boolean("minor").notNull().default(false),
});

export const creatorProfiles = pgTable("creator_profiles", {
  userId: integer("user_id").primaryKey().references(() => users.id),
  channel: text("channel").notNull(),
  followers: integer("followers").notNull(),
  proposal: text("proposal").notNull(),
  status: text("status").notNull().default("pending"),
});

export const clubMembers = pgTable("club_members", {
  id: serial("id").primaryKey(),
  clubId: integer("club_id").notNull().references(() => clubs.id),
  playerId: integer("player_id").notNull().references(() => players.id),
  gameId: integer("game_id").notNull().references(() => games.id),
  role: memberRole("role").notNull().default("player"),
  joinedAt: ts("joined_at").notNull().defaultNow(),
  leftAt: ts("left_at"),
}, (t) => [
  // Un jugador pertenece como mucho a un club por juego a la vez
  uniqueIndex("club_members_one_active").on(t.playerId, t.gameId).where(sql`${t.leftAt} is null`),
]);

export const invites = pgTable("club_invites", {
  email: text("email"),
  token: text("token").primaryKey(),
  clubId: integer("club_id").notNull().references(() => clubs.id),
  gameId: integer("game_id").notNull().references(() => games.id),
  expiresAt: ts("expires_at").notNull(),
});

// ── Competición ─────────────────────────────────────────────────
export const seasons = pgTable("seasons", {
  id: serial("id").primaryKey(),
  gameId: integer("game_id").notNull().references(() => games.id),
  name: text("name").notNull(),
  year: integer("year").notNull(),
  finalsAt: ts("finals_at"),
  closedAt: ts("closed_at"),
});

export const rules = pgTable("rules", {
  scope:text("scope").notNull().default("game"),
  id: serial("id").primaryKey(),
  gameId: integer("game_id").notNull().references(() => games.id),
  version: varchar("version", { length: 20 }).notNull(),
  // Lista de secciones { titulo, cuerpo }
  sections: jsonb("sections").$type<{ title: string; body: string }[]>().notNull(),
  effectiveAt: ts("effective_at").notNull(),
  status: rulesStatus("status").notNull().default("draft"),
  createdAt: ts("created_at").notNull().defaultNow(),
}, (t) => [uniqueIndex("rules_game_version").on(t.gameId, t.version)]);

export const tournaments = pgTable("tournaments", {
  benchLimit:integer("bench_limit").notNull().default(2),
  id: serial("id").primaryKey(),
  gameId: integer("game_id").notNull().references(() => games.id),
  seasonId: integer("season_id").references(() => seasons.id),
  slug: varchar("slug", { length: 80 }).notNull().unique(),
  name: text("name").notNull(),
  startsAt: ts("starts_at").notNull(),
  registrationClosesAt: ts("registration_closes_at").notNull(),
  checkinClosesAt: ts("checkin_closes_at").notNull(),
  timezone: text("timezone").notNull().default("Europe/Madrid"),
  bestOf: integer("best_of").notNull().default(3),
  slots: integer("slots").notNull(),
  status: tournamentStatus("status").notNull().default("draft"),
  rulesId: integer("rules_id").references(() => rules.id),
  // Puntos de temporada por puesto final: { "1": 100, "2": 70, "3": 45, "5": 20 }
  points: jsonb("points").$type<Record<string, number>>().notNull(),
  // Tiebreak guardado al crear: lista ordenada de criterios
  tiebreak: jsonb("tiebreak").$type<string[]>().notNull().default(sql`'["latest_best_placement"]'::jsonb`),
  prizes: jsonb("prizes").$type<string[]>().notNull().default([]),
  creatorId: integer("creator_id").references(() => users.id),
  format: text("format").notNull().default("single"),
  confirmFive: boolean("confirm_five").notNull().default(false),
  broadcastFinal: boolean("broadcast_final").notNull().default(false),
});

export const registrations = pgTable("registrations", {
  id: serial("id").primaryKey(),
  tournamentId: integer("tournament_id").notNull().references(() => tournaments.id),
  clubId: integer("club_id").notNull().references(() => clubs.id),
  status: registrationStatus("status").notNull().default("registered"),
  seed: integer("seed"),
  benchIds: jsonb("bench_ids").$type<number[]>(),
  starterIds: jsonb("starter_ids").$type<number[]>(),
  rosterFrozenAt: ts("roster_frozen_at"),
  checkedInAt: ts("checked_in_at"),
  createdAt: ts("created_at").notNull().defaultNow(),
}, (t) => [uniqueIndex("registrations_unique_club").on(t.tournamentId, t.clubId)]);

// Plantilla congelada de cada inscripción
export const registrationRoster = pgTable("registration_roster", {
  id: serial("id").primaryKey(),
  registrationId: integer("registration_id").notNull().references(() => registrations.id, { onDelete: "cascade" }),
  playerId: integer("player_id").notNull().references(() => players.id),
  role: rosterRole("role").notNull(),
}, (t) => [uniqueIndex("roster_unique_player").on(t.registrationId, t.playerId)]);

export type MatchPrep={a:number;b:number;lineups?:Record<string,number[]>;coaches?:Record<string,number|null>;offers?:Record<string,number[]>;agreed?:number;veto?:{reg:number;map:string;action:"ban"|"pick"}[];pool?:string[]};
export const matches = pgTable("matches", {
  id: serial("id").primaryKey(),
  tournamentId: integer("tournament_id").notNull().references(() => tournaments.id),
  round: integer("round").notNull(),
  position: integer("position").notNull(),
  regAId: integer("reg_a_id").references(() => registrations.id),
  regBId: integer("reg_b_id").references(() => registrations.id),
  bestOf: integer("best_of").notNull(),
  scheduledAt: ts("scheduled_at"),
  roundsA: integer("rounds_a"),
  roundsB: integer("rounds_b"),
  stage: text("stage").notNull().default("knockout"),
  prep: jsonb("prep").$type<MatchPrep>(),
  previousScheduledAt: ts("previous_scheduled_at"),
  status: matchStatus("status").notNull().default("pending"),
  heldForBroadcast: boolean("held_for_broadcast").notNull().default(false),
  scoreA: integer("score_a"),
  scoreB: integer("score_b"),
  winnerRegId: integer("winner_reg_id").references(() => registrations.id),
  officialAt: ts("official_at"),
  nextMatchId: integer("next_match_id"),
  nextSlot: varchar("next_slot", { length: 1 }),
  version: integer("version").notNull().default(0),
}, (t) => [uniqueIndex("matches_slot").on(t.tournamentId, t.round, t.position)]);

export const streamRequests = pgTable("match_stream_requests", {
  id: serial("id").primaryKey(),
  matchId: integer("match_id").notNull().references(() => matches.id, { onDelete: "cascade" }),
  regA: integer("reg_a").notNull().references(() => registrations.id),
  regB: integer("reg_b").notNull().references(() => registrations.id),
  casterId: integer("caster_id").notNull().references(() => users.id),
  channel: text("channel").notNull(),
  voteA: boolean("vote_a"),
  voteB: boolean("vote_b"),
  signerA: integer("signer_a").references(() => users.id),
  signerB: integer("signer_b").references(() => users.id),
}, t => [uniqueIndex("stream_request_fixture_caster").on(t.matchId, t.regA, t.regB, t.casterId, t.channel)]);

export const matchMessages = pgTable("match_messages", {
  id: serial("id").primaryKey(),
  matchId: integer("match_id").notNull().references(() => matches.id, { onDelete: "cascade" }),
  regAId: integer("reg_a_id").notNull().references(() => registrations.id),
  regBId: integer("reg_b_id").notNull().references(() => registrations.id),
  authorId: integer("author_id").references(() => players.id),
  clubId: integer("club_id").references(() => clubs.id),
  staffId: integer("staff_id").references(()=>users.id),
  requestId: varchar("request_id", { length: 36 }).notNull(),
  body: varchar("body", { length: 800 }).notNull(),
  createdAt: ts("created_at").notNull().defaultNow(),
}, t => [
  uniqueIndex("messages_staff_request").on(t.matchId,t.staffId,t.requestId),
  index("messages_room_history").on(t.matchId, t.regAId, t.regBId, t.id),
  uniqueIndex("messages_author_request").on(t.matchId, t.authorId, t.requestId),
]);

export const resultProposals = pgTable("result_proposals", {
  id: serial("id").primaryKey(),
  matchId: integer("match_id").notNull().references(() => matches.id),
  source: proposalSource("source").notNull(),
  // Para callbacks: identificador del proveedor; garantiza idempotencia
  externalId: text("external_id").unique(),
  providerSentAt: ts("provider_sent_at"),
  submittedByClubId: integer("submitted_by_club_id").references(() => clubs.id),
  scoreA: integer("score_a").notNull(),
  scoreB: integer("score_b").notNull(),
  status: proposalStatus("status").notNull().default("pending"),
  createdAt: ts("created_at").notNull().defaultNow(),
});

export const disputes = pgTable("disputes", {
  id: serial("id").primaryKey(),
  matchId: integer("match_id").notNull().references(() => matches.id),
  openedByClubId: integer("opened_by_club_id").notNull().references(() => clubs.id),
  reason: text("reason").notNull(),
  evidence: jsonb("evidence").$type<string[]>().notNull().default(sql`'[]'::jsonb`),
  status: disputeStatus("status").notNull().default("open"),
  resolution: text("resolution"),
  resolvedById: integer("resolved_by_id").references(() => users.id),
  openedAt: ts("opened_at").notNull().defaultNow(),
  resolvedAt: ts("resolved_at"),
}, (t) => [uniqueIndex("disputes_one_open").on(t.matchId).where(sql`${t.status} = 'open'`)]);

// El detalle de mapas queda ligado a una versión inmutable del acta.
export type PlayerLine={playerId:number;kills:number;deaths:number;assists:number};
export const resultHistory = pgTable("result_history", {
  playerSheet:jsonb("player_sheet").$type<PlayerLine[]>(),
  mapSheet: jsonb("map_sheet").$type<{name:string;pick:"A"|"B"|"decider";winner:"A"|"B";rounds?:[number,number]}[]>(),
  id: serial("id").primaryKey(),
  matchId: integer("match_id").notNull().references(() => matches.id),
  scoreA: integer("score_a").notNull(),
  scoreB: integer("score_b").notNull(),
  winnerRegId: integer("winner_reg_id").notNull(),
  actorId: integer("actor_id").references(() => users.id),
  reason: text("reason").notNull(),
  createdAt: ts("created_at").notNull().defaultNow(),
});

// ── Trofeos ─────────────────────────────────────────────────────
export const trophyTypes = pgTable("trophy_types", {
  id: serial("id").primaryKey(),
  code: varchar("code", { length: 40 }).notNull().unique(),
  name: text("name").notNull(),
  tier: trophyTier("tier").notNull(),
});

export const trophies = pgTable("trophies", {
  id: serial("id").primaryKey(),
  trophyTypeId: integer("trophy_type_id").notNull().references(() => trophyTypes.id),
  playerId: integer("player_id").notNull().references(() => players.id),
  tournamentId: integer("tournament_id").references(() => tournaments.id),
  seasonId: integer("season_id").references(() => seasons.id),
  clubId: integer("club_id").notNull().references(() => clubs.id),
  awardedAt: ts("awarded_at").notNull().defaultNow(),
  revokedAt: ts("revoked_at"),
  revokeReason: text("revoke_reason"),
}, (t) => [
  uniqueIndex("trophies_once_per_tournament")
    .on(t.playerId, t.trophyTypeId, t.tournamentId)
    .where(sql`${t.revokedAt} is null and ${t.tournamentId} is not null`),
  uniqueIndex("trophies_once_per_season")
    .on(t.playerId, t.trophyTypeId, t.seasonId)
    .where(sql`${t.revokedAt} is null and ${t.seasonId} is not null`),
  index("trophies_player").on(t.playerId),
]);

// ── Clasificación publicada ─────────────────────────────────────
export const standingsVersions = pgTable("standings_versions", {
  id: serial("id").primaryKey(),
  seasonId: integer("season_id").notNull().references(() => seasons.id),
  version: integer("version").notNull(),
  publishedAt: ts("published_at").notNull().defaultNow(),
  publishedById: integer("published_by_id").references(() => users.id),
  data: jsonb("data").$type<StandingRow[]>().notNull(),
}, (t) => [uniqueIndex("standings_season_version").on(t.seasonId, t.version)]);

export type StandingRow = {
  clubId: number; clubName: string; tag: string; total: number; position: number; shared: boolean;
  breakdown: { tournamentId: number; tournamentName: string; placement: number; points: number; roster: string[] }[];
  tiebreak?: string;
};

// ── Contenido ───────────────────────────────────────────────────
export const news = pgTable("news", {
  tournamentId: integer("tournament_id").references(() => tournaments.id, {onDelete:"set null"}),
  section:text("section").notNull().default("competicion"),
  id: serial("id").primaryKey(),
  slug: varchar("slug", { length: 120 }).notNull().unique(),
  title: text("title").notNull(),
  excerpt: text("excerpt").notNull(),
  body: text("body").notNull(),
  gameId: integer("game_id").references(() => games.id),
  featured: boolean("featured").notNull().default(false),
  status: newsStatus("status").notNull().default("draft"),
  publishAt: ts("publish_at"),
  coverAlt: text("cover_alt").notNull().default(""),
  authorId: integer("author_id").references(() => users.id),
  createdAt: ts("created_at").notNull().defaultNow(),
  updatedAt: ts("updated_at").notNull().defaultNow(),
});

export const homeBanners = pgTable("home_banners", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  description: text("description").notNull(),
  label: text("label").notNull(),
  href: text("href").notNull(),
  artwork: text("artwork").notNull(),
  active: boolean("active").notNull().default(true),
  sort: integer("sort").notNull().default(10),
});

export const partnerInquiries = pgTable("partner_inquiries", {
  topic: text("topic").notNull().default("patrocinio"),
  handledAt: ts("handled_at"),
  id: serial("id").primaryKey(),
  brand: text("brand").notNull(),
  email: text("email").notNull(),
  proposal: text("proposal").notNull(),
  createdAt: ts("created_at").notNull().defaultNow(),
});

export const sponsors = pgTable("sponsors", {
  partnerClass:text("partner_class").notNull().default("general"),
  headline: text("headline"),
  description: text("description"),
  creative: text("creative").notNull().default("studio"),
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  url: text("url").notNull(),
  placement: text("placement").notNull().default("home"),
  category: text("category").notNull().default("general"),
  tier: sponsorTier("tier").notNull().default("colaborador"),
  sort: integer("sort").notNull().default(0),
  active: boolean("active").notNull().default(true),
  validUntil: ts("valid_until"),
});

// ── Trazabilidad y entrega ──────────────────────────────────────
export const auditLog = pgTable("audit_log", {
  id: serial("id").primaryKey(),
  actorId: integer("actor_id").references(() => users.id),
  action: text("action").notNull(),
  entity: text("entity").notNull(),
  entityId: integer("entity_id"),
  data: jsonb("data"),
  createdAt: ts("created_at").notNull().defaultNow(),
});

// Eventos pendientes de envío, escritos en la misma transacción que el cambio
export const systemTasks = pgTable("system_tasks", {
  name: text("name").primaryKey(),
  checkedAt: ts("checked_at").notNull().defaultNow(),
  succeededAt: ts("succeeded_at"),
  failed: boolean("failed").notNull().default(false),
});

export const outbox = pgTable("outbox", {
  id: serial("id").primaryKey(),
  kind: text("kind").notNull(),
  payload: jsonb("payload").notNull(),
  dedupeKey: text("dedupe_key").notNull().unique(),
  createdAt: ts("created_at").notNull().defaultNow(),
  sentAt: ts("sent_at"),
  attempts: integer("attempts").notNull().default(0),
  lastError: text("last_error"),
  availableAt: ts("available_at").notNull().defaultNow(),
  leaseToken: text("lease_token"),
}, t => [index("outbox_due").on(t.availableAt, t.id).where(sql`sent_at is null and attempts < 10`)]);

// Bandeja del jugador. El adaptador de pruebas «envía» escribiendo aquí.
export const notifications = pgTable("notifications", {
  id: serial("id").primaryKey(),
  playerId: integer("player_id").notNull().references(() => players.id),
  kind: text("kind").notNull(),
  title: text("title").notNull(),
  body: text("body").notNull(),
  dedupeKey: text("dedupe_key").notNull().unique(),
  createdAt: ts("created_at").notNull().defaultNow(),
  readAt: ts("read_at"),
});

export const matchShots = pgTable("match_shots", {
 id:serial("id").primaryKey(), matchId:integer("match_id").notNull().references(()=>matches.id,{onDelete:"cascade"}),
 regA:integer("reg_a").notNull().references(()=>registrations.id), regB:integer("reg_b").notNull().references(()=>registrations.id),
 uploader:integer("uploader").notNull().references(()=>users.id), caption:varchar("caption",{length:100}).notNull(), image:text("image").notNull(),
 createdAt:ts("created_at").defaultNow().notNull()
},t=>[index("shot_room").on(t.matchId,t.regA,t.regB)]);
export type PersonalTotals = {label:string; value:number}[];
export const gameLinks=pgTable("game_links",{
 publicLabel:boolean("public_label").notNull().default(false),
 id:serial("id").primaryKey(),playerId:integer("player_id").notNull().references(()=>players.id,{onDelete:"cascade"}),
 provider:varchar("provider",{length:10}).notNull(),subject:varchar("subject",{length:160}).notNull(),label:text("label").notNull(),
 totals:jsonb("totals").$type<PersonalTotals>(), syncedAt:ts("synced_at"),linkedAt:ts("linked_at").defaultNow().notNull()
},t=>[uniqueIndex("game_link_player").on(t.playerId,t.provider),uniqueIndex("game_link_identity").on(t.provider,t.subject)]);

export const socialClaims = pgTable("social_claims", {
  playerId: integer("player_id").primaryKey().references(() => players.id, {onDelete:"cascade"}),
  handle: varchar("handle", {length:15}).notNull(),
  challenge: text("challenge").notNull(),
});

export const tickets = pgTable("tickets", {
  id:serial("id").primaryKey(), owner:integer("owner").references(()=>users.id),
  clubId:integer("club_id").references(()=>clubs.id), matchId:integer("match_id").references(()=>matches.id),
  regA:integer("reg_a"), regB:integer("reg_b"),
  disputeId:integer("dispute_id").unique().references(()=>disputes.id),
  subject:text("subject").notNull(), category:text("category").notNull(),
  status:text("status").notNull().default("open"), assigned:integer("assigned").references(()=>users.id),
  urgent:boolean("urgent").notNull().default(false), requestKey:text("request_key").unique(),
  updatedAt:ts("updated_at").defaultNow().notNull()
});
export const ticketPosts = pgTable("ticket_posts", {
  id:serial("id").primaryKey(), ticketId:integer("ticket_id").notNull().references(()=>tickets.id,{onDelete:"cascade"}),
  author:integer("author").references(()=>users.id), writer:text("writer").notNull(),
  body:text("body").notNull(), internal:boolean("internal").notNull().default(false),
  createdAt:ts("created_at").defaultNow().notNull(), requestKey:text("request_key").unique()
},t=>[index("ticket_thread").on(t.ticketId,t.id)]);
export const ticketReceipts=pgTable("ticket_receipts",{
  account:integer("account").notNull().references(()=>users.id),post:integer("post").notNull().references(()=>ticketPosts.id,{onDelete:"cascade"})
},t=>[uniqueIndex("ticket_receipt_once").on(t.account,t.post)]);
export const supportFaq=pgTable("support_faq",{
  id:serial("id").primaryKey(), question:text("question").notNull(), answer:text("answer").notNull(), source:text("source").notNull(),
  scope:text("scope").notNull().default("global"),revision:integer("revision").notNull().default(1), published:boolean("published").notNull().default(false)
});
export const creatorInvites=pgTable("creator_invites",{
  digest:text("digest").primaryKey(), email:text("email").notNull(), expiresAt:ts("expires_at").notNull(), issuedBy:integer("issued_by").notNull().references(()=>users.id)
});

export const broadcasts=pgTable("broadcasts",{
 id:serial("id").primaryKey(),clubId:integer("club_id").references(()=>clubs.id),gameId:integer("game_id").notNull().references(()=>games.id),tournamentId:integer("tournament_id").references(()=>tournaments.id),label:text("label").notNull(),channel:text("channel").notNull(),liveUntil:ts("live_until").notNull(),automatic:boolean("automatic").notNull().default(false),demo:boolean("demo").notNull().default(false)
});
export const patchNotes=pgTable("patch_notes",{
 game:text("game").primaryKey(),version:text("version").notNull(),url:text("url").notNull(),impact:text("impact").notNull(),checkedAt:ts("checked_at").notNull()
});
export const vacancies=pgTable("club_vacancies",{
 id:serial("id").primaryKey(),clubId:integer("club_id").notNull().references(()=>clubs.id),gameId:integer("game_id").notNull().references(()=>games.id),kind:text("kind").notNull(),title:text("title").notNull(),detail:text("detail").notNull(),active:boolean("active").notNull().default(true),created:ts("created").notNull().defaultNow()
});
export const clubApplications=pgTable("club_contacts",{
 id:serial("id").primaryKey(),vacancyId:integer("vacancy_id").references(()=>vacancies.id),clubId:integer("club_id").notNull().references(()=>clubs.id),applicant:integer("applicant").references(()=>users.id),email:text("email").notNull().default(""),name:text("name").notNull().default(""),message:text("message").notNull(),state:text("state").notNull().default("pending"),created:ts("created").notNull().defaultNow()
},t=>[uniqueIndex("club_contact_once").on(t.clubId,t.applicant),uniqueIndex("club_contact_email_target").on(t.clubId,t.email,sql`coalesce(${t.vacancyId},0)`)]);

export const helpRatings=pgTable("help_ratings",{
 key:text("key").primaryKey(),faqId:integer("faq_id").notNull().references(()=>supportFaq.id),resolved:boolean("resolved").notNull(),updatedAt:ts("updated_at").notNull().defaultNow()
});

export const communityBriefs=pgTable("community_briefs",{
 id:serial("id").primaryKey(),ownerId:integer("owner_id").references(()=>users.id),email:text("email").notNull(),channel:text("channel").notNull(),title:text("title").notNull(),gameId:integer("game_id").notNull().references(()=>games.id),mode:text("mode").notNull(),state:text("state").notNull().default("pending"),capacity:integer("capacity").notNull(),startsAt:ts("starts_at").notNull(),created:ts("created").notNull().defaultNow()
},t=>[uniqueIndex("brief_submission").on(t.email,t.title,t.startsAt)]);
export const fanEntries=pgTable("fan_entries",{
 id:serial("id").primaryKey(),briefId:integer("brief_id").notNull().references(()=>communityBriefs.id),alias:text("alias").notNull(),email:text("email").notNull(),state:text("state").notNull().default("active"),created:ts("created").notNull().defaultNow()
},t=>[uniqueIndex("fan_once").on(t.briefId,t.email)]);

export const rewards=pgTable("rewards",{
 id:serial("id").primaryKey(),title:text("title").notNull(),audience:text("audience").notNull(),cost:integer("cost").notNull(),stock:integer("stock").notNull(),active:boolean("active").notNull().default(true)
});
export const redemptions=pgTable("redemptions",{
 id:serial("id").primaryKey(),rewardId:integer("reward_id").references(()=>rewards.id).notNull(),account:integer("account").references(()=>users.id).notNull(),clubId:integer("club_id").references(()=>clubs.id),wallet:text("wallet").notNull(),cost:integer("cost").notNull(),nonce:text("nonce").unique().notNull(),status:text("status").default("pending").notNull(),created:ts("created").defaultNow().notNull()
});
export const redemptionFiles = pgTable("redemption_files", {
  redemptionId: integer("redemption_id").primaryKey().references(() => redemptions.id, {onDelete:"cascade"}),
  filename: text("filename").notNull(),
  body: text("body").notNull(),
});
export const serverRooms=pgTable("server_rooms",{
 matchId:integer("match_id").primaryKey().references(()=>matches.id),lease:text("lease").unique().notNull(),activeMap:text("active_map"),address:text("address").notNull(),teamA:jsonb("team_a").$type<string[]>().notNull(),teamB:jsonb("team_b").$type<string[]>().notNull(),maps:jsonb("maps").$type<string[]>().notNull(),online:jsonb("online").$type<string[]>().notNull().default([]),state:text("state").default("joining").notNull(),deadline:ts("deadline").notNull(),observed:ts("observed"),demo:boolean("demo").default(false).notNull()
});

export const tournamentReferees=pgTable("tournament_referees",{
  tournamentId:integer("tournament_id").notNull().references(()=>tournaments.id,{onDelete:"cascade"}),
  userId:integer("user_id").notNull().references(()=>users.id,{onDelete:"cascade"}),
},t=>[primaryKey({columns:[t.tournamentId,t.userId]})]);

export const dailyVisits = pgTable("daily_visits", {
  playerId: integer("player_id").primaryKey().references(() => players.id, {onDelete:"cascade"}),
  lastDay: varchar("last_day",{length:10}).notNull(),
  total: integer("total").notNull().default(1),
});

export const passwordResets=pgTable("password_resets",{
  id:text("id").primaryKey(),userId:integer("user_id").notNull().references(()=>users.id,{onDelete:"cascade"}),
  digest:text("digest").notNull().unique(),expiresAt:ts("expires_at").notNull(),usedAt:ts("used_at")
});
export const resetLimits=pgTable("reset_limits",{key:text("key").primaryKey(),since:ts("since").notNull(),hits:integer("hits").notNull()});

export const ticketProofs=pgTable("ticket_proofs",{ticketId:integer("ticket_id").primaryKey().references(()=>tickets.id,{onDelete:"cascade"}),image:text("image").notNull()});

export const profileSignatures = pgTable("profile_signatures", {
  id: serial("id").primaryKey(),
  recipient: integer("recipient").notNull().references(()=>players.id,{onDelete:"cascade"}),
  author: integer("author").notNull().references(()=>players.id,{onDelete:"cascade"}),
  message: varchar("message",{length:160}).notNull(),
  status: text("status").notNull().default("pending"),
  createdAt: ts("created_at").notNull().defaultNow(),
}, t=>[uniqueIndex("signature_author_recipient").on(t.author,t.recipient),index("signature_moderation").on(t.recipient,t.status,t.id)]);
export const scrimSeats=pgTable("scrim_seats",{
  player:integer("player_id").primaryKey().references(()=>players.id),
  game:integer("game_id").notNull().references(()=>games.id),
  club:integer("club_id").notNull().references(()=>clubs.id),
  leader:integer("leader").notNull().references(()=>players.id),
  mode:text("mode").notNull(), ticket:text("ticket").notNull(),
  room:text("room"),side:integer("side"),lobby:varchar("lobby",{length:80}).notNull().default(""),
  joinedAt:ts("joined_at").notNull().defaultNow(),expiresAt:ts("expires_at").notNull(),
});
