ALTER TABLE games ADD COLUMN bench_limit integer NOT NULL DEFAULT 2 CHECK (bench_limit BETWEEN 0 AND 3);
--> statement-breakpoint
ALTER TABLE tournaments ADD COLUMN bench_limit integer NOT NULL DEFAULT 2 CHECK (bench_limit BETWEEN 0 AND 3);
--> statement-breakpoint
UPDATE rules SET sections=replace(sections::text,'entre 5 y 8 jugadores de','{{plantilla}} de')::jsonb WHERE scope='game' AND sections::text LIKE '%entre 5 y 8 jugadores de%';
