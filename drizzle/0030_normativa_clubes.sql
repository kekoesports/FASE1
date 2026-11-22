CREATE TABLE club_agreements (
  id serial PRIMARY KEY,
  club_id integer NOT NULL REFERENCES clubs(id),
  signer_id integer NOT NULL REFERENCES users(id),
  signer_name text NOT NULL,
  document_hash text NOT NULL,
  version text NOT NULL,
  declaration text NOT NULL,
  signed_at timestamptz NOT NULL DEFAULT now()
);
--> statement-breakpoint
CREATE UNIQUE INDEX club_agreements_version ON club_agreements(club_id, document_hash);
--> statement-breakpoint
UPDATE games SET bench_limit=2 WHERE slug='counter-strike-2';
--> statement-breakpoint
ALTER TABLE games ADD CONSTRAINT cs2_bench_limit CHECK (slug <> 'counter-strike-2' OR bench_limit=2);
--> statement-breakpoint
INSERT INTO sponsors(name,url,placement,category,tier,partner_class,description)
SELECT 'Mesa de Clubes','','home','general','colaborador','institucional','Asociación de clubes amateurs y semiprofesionales que impulsa FASE1 y su normativa de convivencia.'
WHERE NOT EXISTS(SELECT 1 FROM sponsors WHERE lower(trim(name))='mesa de clubes');
