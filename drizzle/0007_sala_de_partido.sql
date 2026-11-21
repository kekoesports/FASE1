CREATE TABLE "match_messages" (
	"id" serial PRIMARY KEY NOT NULL,
	"match_id" integer NOT NULL,
	"reg_a_id" integer NOT NULL,
	"reg_b_id" integer NOT NULL,
	"author_id" integer NOT NULL,
	"club_id" integer NOT NULL,
	"request_id" varchar(36) NOT NULL,
	"body" varchar(800) NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "match_messages" ADD CONSTRAINT "match_messages_match_id_matches_id_fk" FOREIGN KEY ("match_id") REFERENCES "public"."matches"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "match_messages" ADD CONSTRAINT "match_messages_reg_a_id_registrations_id_fk" FOREIGN KEY ("reg_a_id") REFERENCES "public"."registrations"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "match_messages" ADD CONSTRAINT "match_messages_reg_b_id_registrations_id_fk" FOREIGN KEY ("reg_b_id") REFERENCES "public"."registrations"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "match_messages" ADD CONSTRAINT "match_messages_author_id_players_id_fk" FOREIGN KEY ("author_id") REFERENCES "public"."players"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "match_messages" ADD CONSTRAINT "match_messages_club_id_clubs_id_fk" FOREIGN KEY ("club_id") REFERENCES "public"."clubs"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "messages_room_history" ON "match_messages" USING btree ("match_id","reg_a_id","reg_b_id","id");--> statement-breakpoint
CREATE UNIQUE INDEX "messages_author_request" ON "match_messages" USING btree ("match_id","author_id","request_id");