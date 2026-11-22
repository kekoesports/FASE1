ALTER TABLE "users" ADD COLUMN "login_window" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "login_attempts" integer DEFAULT 0 NOT NULL;