CREATE TABLE "help_ratings" (
	"key" text PRIMARY KEY NOT NULL,
	"faq_id" integer NOT NULL,
	"resolved" boolean NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "help_ratings" ADD CONSTRAINT "help_ratings_faq_id_support_faq_id_fk" FOREIGN KEY ("faq_id") REFERENCES "public"."support_faq"("id") ON DELETE no action ON UPDATE no action;