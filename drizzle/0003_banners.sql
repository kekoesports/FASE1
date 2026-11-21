CREATE TABLE "home_banners" (
	"id" serial PRIMARY KEY NOT NULL,
	"title" text NOT NULL,
	"description" text NOT NULL,
	"label" text NOT NULL,
	"href" text NOT NULL,
	"artwork" text NOT NULL,
	"active" boolean DEFAULT true NOT NULL,
	"sort" integer DEFAULT 10 NOT NULL
);

--> statement-breakpoint
INSERT INTO "home_banners" ("title","description","label","href","artwork")
VALUES ('¿Quieres pertenecer a FASE1?', 'Presenta tu club y compite con tu plantilla en el próximo Open.', 'Entra con tu equipo', '/equipo', '/equipo-arena.webp');
