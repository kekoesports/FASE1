CREATE TABLE "daily_visits" (
	"player_id" integer PRIMARY KEY NOT NULL,
	"last_day" varchar(10) NOT NULL,
	"total" integer DEFAULT 1 NOT NULL
);
--> statement-breakpoint
ALTER TABLE "daily_visits" ADD CONSTRAINT "daily_visits_player_id_players_id_fk" FOREIGN KEY ("player_id") REFERENCES "public"."players"("id") ON DELETE cascade ON UPDATE no action;