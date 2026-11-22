CREATE TABLE "creator_invites" (
	"digest" text PRIMARY KEY NOT NULL,
	"email" text NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"issued_by" integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE "support_faq" (
	"id" serial PRIMARY KEY NOT NULL,
	"question" text NOT NULL,
	"answer" text NOT NULL,
	"source" text NOT NULL,
	"scope" text DEFAULT 'global' NOT NULL,
	"revision" integer DEFAULT 1 NOT NULL,
	"published" boolean DEFAULT false NOT NULL
);
--> statement-breakpoint
CREATE TABLE "ticket_posts" (
	"id" serial PRIMARY KEY NOT NULL,
	"ticket_id" integer NOT NULL,
	"author" integer,
	"writer" text NOT NULL,
	"body" text NOT NULL,
	"internal" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"request_key" text,
	CONSTRAINT "ticket_posts_request_key_unique" UNIQUE("request_key")
);
--> statement-breakpoint
CREATE TABLE "ticket_receipts" (
	"account" integer NOT NULL,
	"post" integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE "tickets" (
	"id" serial PRIMARY KEY NOT NULL,
	"owner" integer,
	"club_id" integer,
	"match_id" integer,
	"reg_a" integer,
	"reg_b" integer,
	"dispute_id" integer,
	"subject" text NOT NULL,
	"category" text NOT NULL,
	"status" text DEFAULT 'open' NOT NULL,
	"assigned" integer,
	"urgent" boolean DEFAULT false NOT NULL,
	"request_key" text,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "tickets_dispute_id_unique" UNIQUE("dispute_id"),
	CONSTRAINT "tickets_request_key_unique" UNIQUE("request_key")
);
--> statement-breakpoint
ALTER TABLE "creator_invites" ADD CONSTRAINT "creator_invites_issued_by_users_id_fk" FOREIGN KEY ("issued_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ticket_posts" ADD CONSTRAINT "ticket_posts_ticket_id_tickets_id_fk" FOREIGN KEY ("ticket_id") REFERENCES "public"."tickets"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ticket_posts" ADD CONSTRAINT "ticket_posts_author_users_id_fk" FOREIGN KEY ("author") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ticket_receipts" ADD CONSTRAINT "ticket_receipts_account_users_id_fk" FOREIGN KEY ("account") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ticket_receipts" ADD CONSTRAINT "ticket_receipts_post_ticket_posts_id_fk" FOREIGN KEY ("post") REFERENCES "public"."ticket_posts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tickets" ADD CONSTRAINT "tickets_owner_users_id_fk" FOREIGN KEY ("owner") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tickets" ADD CONSTRAINT "tickets_club_id_clubs_id_fk" FOREIGN KEY ("club_id") REFERENCES "public"."clubs"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tickets" ADD CONSTRAINT "tickets_match_id_matches_id_fk" FOREIGN KEY ("match_id") REFERENCES "public"."matches"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tickets" ADD CONSTRAINT "tickets_dispute_id_disputes_id_fk" FOREIGN KEY ("dispute_id") REFERENCES "public"."disputes"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tickets" ADD CONSTRAINT "tickets_assigned_users_id_fk" FOREIGN KEY ("assigned") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "ticket_thread" ON "ticket_posts" USING btree ("ticket_id","id");--> statement-breakpoint
CREATE UNIQUE INDEX "ticket_receipt_once" ON "ticket_receipts" USING btree ("account","post");

--> statement-breakpoint
CREATE FUNCTION fase1_dispute_ticket() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE ticket_no integer;
BEGIN
  IF TG_OP = 'INSERT' THEN
    INSERT INTO tickets(club_id,match_id,reg_a,reg_b,dispute_id,subject,category,urgent)
    SELECT NEW.opened_by_club_id,m.id,m.reg_a_id,m.reg_b_id,NEW.id,'Reclamación de resultado','resultado',true FROM matches m WHERE m.id=NEW.match_id RETURNING id INTO ticket_no;
    INSERT INTO ticket_posts(ticket_id,writer,body) VALUES(ticket_no,'club',NEW.reason);
  ELSIF NEW.status='resolved' AND OLD.status='open' THEN
    UPDATE tickets SET status='closed', assigned=NEW.resolved_by_id,updated_at=now() WHERE dispute_id=NEW.id RETURNING id INTO ticket_no;
    INSERT INTO ticket_posts(ticket_id,writer,author,body) VALUES(ticket_no,'organización',NEW.resolved_by_id,NEW.resolution);
  END IF;
  RETURN NEW;
END $$;
--> statement-breakpoint
CREATE TRIGGER fase1_sync_dispute AFTER INSERT OR UPDATE OF status ON disputes FOR EACH ROW EXECUTE FUNCTION fase1_dispute_ticket();
--> statement-breakpoint
INSERT INTO tickets(club_id,match_id,reg_a,reg_b,dispute_id,subject,category,urgent,updated_at)
SELECT d.opened_by_club_id,m.id,m.reg_a_id,m.reg_b_id,d.id,'Reclamación de resultado','resultado',true,d.opened_at FROM disputes d JOIN matches m ON m.id=d.match_id WHERE d.status='open';
--> statement-breakpoint
INSERT INTO ticket_posts(ticket_id,writer,body,created_at) SELECT t.id,'club',d.reason,d.opened_at FROM tickets t JOIN disputes d ON d.id=t.dispute_id;
--> statement-breakpoint
INSERT INTO support_faq(question,answer,source,published) VALUES
('¿Quién hace el check-in?', 'Lo confirma la capitanía desde Mi equipo mientras esté abierto el check-in. Los cinco titulares quedan fijados al cerrar las inscripciones.', '/equipo',true),
('¿Cómo funciona un BO3?', 'Gana el primer equipo que consigue dos mapas o partidas. La serie puede terminar 2–0 o 2–1.', '/normativa-general',true),
('¿Cómo inscribo a mi equipo?', 'La capitanía de un club admitido abre la ficha del torneo, selecciona cinco titulares de ese juego y confirma la inscripción antes del cierre.', '/equipo',true);
