ALTER TABLE game_links ADD COLUMN public_label boolean NOT NULL DEFAULT false;
--> statement-breakpoint
CREATE TABLE social_claims (
  player_id integer PRIMARY KEY REFERENCES players(id) ON DELETE CASCADE,
  handle varchar(15) NOT NULL,
  challenge text NOT NULL
);
