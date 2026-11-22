ALTER TABLE "club_contacts" ALTER COLUMN "applicant" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "club_contacts" ADD COLUMN "email" text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "club_contacts" ADD COLUMN "name" text DEFAULT '' NOT NULL;--> statement-breakpoint
CREATE UNIQUE INDEX "club_contact_email" ON "club_contacts" USING btree ("club_id","email");