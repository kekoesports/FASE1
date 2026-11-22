CREATE TABLE "broadcasts" (
	"id" serial PRIMARY KEY NOT NULL,
	"club_id" integer,
	"game_id" integer NOT NULL,
	"tournament_id" integer,
	"label" text NOT NULL,
	"channel" text NOT NULL,
	"live_until" timestamp with time zone NOT NULL,
	"demo" boolean DEFAULT false NOT NULL
);
--> statement-breakpoint
CREATE TABLE "club_contacts" (
	"id" serial PRIMARY KEY NOT NULL,
	"club_id" integer NOT NULL,
	"applicant" integer NOT NULL,
	"message" text NOT NULL,
	"state" text DEFAULT 'pending' NOT NULL,
	"created" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "patch_notes" (
	"game" text PRIMARY KEY NOT NULL,
	"version" text NOT NULL,
	"url" text NOT NULL,
	"impact" text NOT NULL,
	"checked_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
ALTER TABLE "clubs" ADD COLUMN "showcase" jsonb;--> statement-breakpoint
ALTER TABLE "matches" ADD COLUMN "stage" text DEFAULT 'knockout' NOT NULL;--> statement-breakpoint
ALTER TABLE "matches" ADD COLUMN "prep" jsonb;--> statement-breakpoint
ALTER TABLE "registrations" ADD COLUMN "bench_ids" jsonb;--> statement-breakpoint
ALTER TABLE "tournaments" ADD COLUMN "format" text DEFAULT 'single' NOT NULL;--> statement-breakpoint
ALTER TABLE "tournaments" ADD COLUMN "confirm_five" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "broadcasts" ADD CONSTRAINT "broadcasts_club_id_clubs_id_fk" FOREIGN KEY ("club_id") REFERENCES "public"."clubs"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "broadcasts" ADD CONSTRAINT "broadcasts_game_id_games_id_fk" FOREIGN KEY ("game_id") REFERENCES "public"."games"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "broadcasts" ADD CONSTRAINT "broadcasts_tournament_id_tournaments_id_fk" FOREIGN KEY ("tournament_id") REFERENCES "public"."tournaments"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "club_contacts" ADD CONSTRAINT "club_contacts_club_id_clubs_id_fk" FOREIGN KEY ("club_id") REFERENCES "public"."clubs"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "club_contacts" ADD CONSTRAINT "club_contacts_applicant_users_id_fk" FOREIGN KEY ("applicant") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "club_contact_once" ON "club_contacts" USING btree ("club_id","applicant");