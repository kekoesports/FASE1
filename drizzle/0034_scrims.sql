CREATE TABLE scrim_seats (
 player_id integer PRIMARY KEY REFERENCES players(id),
 game_id integer NOT NULL REFERENCES games(id),
 club_id integer NOT NULL REFERENCES clubs(id),
 leader integer NOT NULL REFERENCES players(id),
 ticket text NOT NULL,
 mode text NOT NULL CHECK(mode IN ('solo','team')),
 room text, side integer CHECK(side IN (1,2)),
 lobby varchar(80) NOT NULL DEFAULT '',
 joined_at timestamptz NOT NULL DEFAULT now(),
 expires_at timestamptz NOT NULL,
 CHECK ((room IS NULL) = (side IS NULL))
);
--> statement-breakpoint
CREATE INDEX scrims_pool ON scrim_seats(game_id, mode, joined_at);
--> statement-breakpoint
CREATE INDEX scrims_room ON scrim_seats(room);
