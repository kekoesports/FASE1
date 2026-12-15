CREATE TABLE redemption_files (
 redemption_id integer PRIMARY KEY REFERENCES redemptions(id) ON DELETE CASCADE,
 filename text NOT NULL,
 body text NOT NULL
);