CREATE TABLE match_stream_requests (
  id serial PRIMARY KEY,
  match_id integer NOT NULL REFERENCES matches(id) ON DELETE CASCADE,
  reg_a integer NOT NULL REFERENCES registrations(id),
  reg_b integer NOT NULL REFERENCES registrations(id),
  caster_id integer NOT NULL REFERENCES users(id),
  channel text NOT NULL,
  vote_a boolean,
  vote_b boolean,
  signer_a integer REFERENCES users(id),
  signer_b integer REFERENCES users(id),
  CHECK (reg_a <> reg_b),
  CHECK ((vote_a IS NULL) = (signer_a IS NULL)),
  CHECK ((vote_b IS NULL) = (signer_b IS NULL))
);
--> statement-breakpoint
CREATE UNIQUE INDEX stream_request_fixture_caster ON match_stream_requests(match_id, reg_a, reg_b, caster_id, channel);
