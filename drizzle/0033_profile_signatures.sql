CREATE TABLE profile_signatures (
  id serial PRIMARY KEY,
  recipient integer NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  author integer NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  message varchar(160) NOT NULL,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','hidden')),
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (author <> recipient),
  CHECK (length(message) BETWEEN 3 AND 160)
);
--> statement-breakpoint
CREATE UNIQUE INDEX signature_author_recipient ON profile_signatures (author, recipient);
--> statement-breakpoint
CREATE INDEX signature_moderation ON profile_signatures (recipient, status, id);
