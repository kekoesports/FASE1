CREATE TABLE "redemptions" (
	"id" serial PRIMARY KEY NOT NULL,
	"reward_id" integer NOT NULL,
	"account" integer NOT NULL,
	"club_id" integer,
	"wallet" text NOT NULL,
	"cost" integer NOT NULL,
	"nonce" text NOT NULL,
	"status" text DEFAULT 'pending' NOT NULL,
	"created" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "redemptions_nonce_unique" UNIQUE("nonce")
);
--> statement-breakpoint
CREATE TABLE "rewards" (
	"id" serial PRIMARY KEY NOT NULL,
	"title" text NOT NULL,
	"audience" text NOT NULL,
	"cost" integer NOT NULL,
	"stock" integer NOT NULL,
	"active" boolean DEFAULT true NOT NULL
);
--> statement-breakpoint
CREATE TABLE "server_rooms" (
	"match_id" integer PRIMARY KEY NOT NULL,
	"lease" text NOT NULL,
	"address" text NOT NULL,
	"team_a" jsonb NOT NULL,
	"team_b" jsonb NOT NULL,
	"maps" jsonb NOT NULL,
	"online" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"state" text DEFAULT 'joining' NOT NULL,
	"deadline" timestamp with time zone NOT NULL,
	"observed" timestamp with time zone,
	"demo" boolean DEFAULT false NOT NULL,
	CONSTRAINT "server_rooms_lease_unique" UNIQUE("lease")
);
--> statement-breakpoint
ALTER TABLE "tournaments" ADD COLUMN "prizes" jsonb DEFAULT '[]'::jsonb NOT NULL;--> statement-breakpoint
ALTER TABLE "redemptions" ADD CONSTRAINT "redemptions_reward_id_rewards_id_fk" FOREIGN KEY ("reward_id") REFERENCES "public"."rewards"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "redemptions" ADD CONSTRAINT "redemptions_account_users_id_fk" FOREIGN KEY ("account") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "redemptions" ADD CONSTRAINT "redemptions_club_id_clubs_id_fk" FOREIGN KEY ("club_id") REFERENCES "public"."clubs"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "server_rooms" ADD CONSTRAINT "server_rooms_match_id_matches_id_fk" FOREIGN KEY ("match_id") REFERENCES "public"."matches"("id") ON DELETE no action ON UPDATE no action;