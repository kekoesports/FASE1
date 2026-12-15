ALTER TABLE outbox ADD COLUMN available_at timestamptz NOT NULL DEFAULT now(),
  ADD COLUMN lease_token text;
--> statement-breakpoint
CREATE INDEX outbox_due ON outbox (available_at, id) WHERE sent_at IS NULL AND attempts < 10;
--> statement-breakpoint
CREATE TABLE system_tasks (
  name text PRIMARY KEY,
  checked_at timestamptz NOT NULL DEFAULT now(),
  succeeded_at timestamptz,
  failed boolean NOT NULL DEFAULT false
);
