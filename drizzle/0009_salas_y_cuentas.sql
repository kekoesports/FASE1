CREATE TABLE "game_links" (
	"id" serial PRIMARY KEY NOT NULL,
	"player_id" integer NOT NULL,
	"provider" varchar(10) NOT NULL,
	"subject" varchar(160) NOT NULL,
	"label" text NOT NULL,
	"totals" jsonb,
	"synced_at" timestamp with time zone,
	"linked_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "match_shots" (
	"id" serial PRIMARY KEY NOT NULL,
	"match_id" integer NOT NULL,
	"reg_a" integer NOT NULL,
	"reg_b" integer NOT NULL,
	"uploader" integer NOT NULL,
	"caption" varchar(100) NOT NULL,
	"image" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "match_messages" ALTER COLUMN "author_id" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "match_messages" ALTER COLUMN "club_id" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "match_messages" ADD COLUMN "staff_id" integer;--> statement-breakpoint
ALTER TABLE "game_links" ADD CONSTRAINT "game_links_player_id_players_id_fk" FOREIGN KEY ("player_id") REFERENCES "public"."players"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "match_shots" ADD CONSTRAINT "match_shots_match_id_matches_id_fk" FOREIGN KEY ("match_id") REFERENCES "public"."matches"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "match_shots" ADD CONSTRAINT "match_shots_reg_a_registrations_id_fk" FOREIGN KEY ("reg_a") REFERENCES "public"."registrations"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "match_shots" ADD CONSTRAINT "match_shots_reg_b_registrations_id_fk" FOREIGN KEY ("reg_b") REFERENCES "public"."registrations"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "match_shots" ADD CONSTRAINT "match_shots_uploader_users_id_fk" FOREIGN KEY ("uploader") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "game_link_player" ON "game_links" USING btree ("player_id","provider");--> statement-breakpoint
CREATE UNIQUE INDEX "game_link_identity" ON "game_links" USING btree ("provider","subject");--> statement-breakpoint
CREATE INDEX "shot_room" ON "match_shots" USING btree ("match_id","reg_a","reg_b");--> statement-breakpoint
ALTER TABLE "match_messages" ADD CONSTRAINT "match_messages_staff_id_users_id_fk" FOREIGN KEY ("staff_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "messages_staff_request" ON "match_messages" USING btree ("match_id","staff_id","request_id");