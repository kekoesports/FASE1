CREATE TABLE "partner_inquiries" (
	"id" serial PRIMARY KEY NOT NULL,
	"brand" text NOT NULL,
	"email" text NOT NULL,
	"proposal" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "players" ADD COLUMN "portrait" text;--> statement-breakpoint
ALTER TABLE "sponsors" ADD COLUMN "headline" text;--> statement-breakpoint
ALTER TABLE "sponsors" ADD COLUMN "description" text;--> statement-breakpoint
ALTER TABLE "sponsors" ADD COLUMN "creative" text DEFAULT 'studio' NOT NULL;