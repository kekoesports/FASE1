CREATE TABLE password_resets (
 id text PRIMARY KEY, user_id integer NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 digest text NOT NULL UNIQUE, expires_at timestamptz NOT NULL, used_at timestamptz
);
--> statement-breakpoint
CREATE TABLE reset_limits (key text PRIMARY KEY, since timestamptz NOT NULL, hits integer NOT NULL);
