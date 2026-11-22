CREATE TABLE "community_briefs" (
	"id" serial PRIMARY KEY NOT NULL,
	"owner_id" integer,
	"email" text NOT NULL,
	"channel" text NOT NULL,
	"title" text NOT NULL,
	"game_id" integer NOT NULL,
	"mode" text NOT NULL,
	"state" text DEFAULT 'pending' NOT NULL,
	"capacity" integer NOT NULL,
	"starts_at" timestamp with time zone NOT NULL,
	"created" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "fan_entries" (
	"id" serial PRIMARY KEY NOT NULL,
	"brief_id" integer NOT NULL,
	"alias" text NOT NULL,
	"email" text NOT NULL,
	"state" text DEFAULT 'active' NOT NULL,
	"created" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "club_vacancies" (
	"id" serial PRIMARY KEY NOT NULL,
	"club_id" integer NOT NULL,
	"game_id" integer NOT NULL,
	"kind" text NOT NULL,
	"title" text NOT NULL,
	"detail" text NOT NULL,
	"active" boolean DEFAULT true NOT NULL,
	"created" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
DROP INDEX "club_contact_email";--> statement-breakpoint
ALTER TABLE "club_contacts" ADD COLUMN "vacancy_id" integer;--> statement-breakpoint
ALTER TABLE "news" ADD COLUMN "section" text DEFAULT 'competicion' NOT NULL;--> statement-breakpoint
ALTER TABLE "sponsors" ADD COLUMN "partner_class" text DEFAULT 'general' NOT NULL;--> statement-breakpoint
ALTER TABLE "community_briefs" ADD CONSTRAINT "community_briefs_owner_id_users_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "community_briefs" ADD CONSTRAINT "community_briefs_game_id_games_id_fk" FOREIGN KEY ("game_id") REFERENCES "public"."games"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "fan_entries" ADD CONSTRAINT "fan_entries_brief_id_community_briefs_id_fk" FOREIGN KEY ("brief_id") REFERENCES "public"."community_briefs"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "club_vacancies" ADD CONSTRAINT "club_vacancies_club_id_clubs_id_fk" FOREIGN KEY ("club_id") REFERENCES "public"."clubs"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "club_vacancies" ADD CONSTRAINT "club_vacancies_game_id_games_id_fk" FOREIGN KEY ("game_id") REFERENCES "public"."games"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "brief_submission" ON "community_briefs" USING btree ("email","title","starts_at");--> statement-breakpoint
CREATE UNIQUE INDEX "fan_once" ON "fan_entries" USING btree ("brief_id","email");--> statement-breakpoint
ALTER TABLE "club_contacts" ADD CONSTRAINT "club_contacts_vacancy_id_club_vacancies_id_fk" FOREIGN KEY ("vacancy_id") REFERENCES "public"."club_vacancies"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "club_contact_email_target" ON "club_contacts" USING btree ("club_id","email",coalesce("vacancy_id",0));

--> statement-breakpoint
INSERT INTO support_faq(question,answer,source,published) VALUES
('¿Cómo solicito una vacante de jugador o creador?', 'En Noticias, elige Convocatorias y tu juego. Abre la vacante del club y envía tu alias, correo y presentación. La capitanía recibe la candidatura en su bandeja.', '/noticias?seccion=convocatorias', true),
('¿Cómo funciona la lista de espera de un reto 1v1?', 'Reserva tu turno desde la página del reto. Si se llena, entras en orden de llegada. Cuando el creador libera una plaza, avanza la primera persona en espera.', '/creadores#comunidad', true),
('¿Cómo puedo patrocinar un torneo?', 'Consulta las categorías de partners y presenta tu propuesta desde el formulario de marcas. Organización revisa la ubicación y el juego antes de publicar.', '/partners', true);
