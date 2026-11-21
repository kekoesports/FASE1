CREATE TABLE "club_applicants" (
	"club_id" integer PRIMARY KEY NOT NULL,
	"user_id" integer NOT NULL,
	"game_id" integer NOT NULL,
	"nick" varchar(40) NOT NULL,
	"minor" boolean DEFAULT false NOT NULL,
	CONSTRAINT "club_applicants_user_id_unique" UNIQUE("user_id"),
	CONSTRAINT "club_applicants_nick_unique" UNIQUE("nick")
);
--> statement-breakpoint
ALTER TABLE "club_applicants" ADD CONSTRAINT "club_applicants_club_id_clubs_id_fk" FOREIGN KEY ("club_id") REFERENCES "public"."clubs"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "club_applicants" ADD CONSTRAINT "club_applicants_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "club_applicants" ADD CONSTRAINT "club_applicants_game_id_games_id_fk" FOREIGN KEY ("game_id") REFERENCES "public"."games"("id") ON DELETE no action ON UPDATE no action;