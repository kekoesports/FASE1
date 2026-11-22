ALTER TABLE "news" ADD COLUMN "tournament_id" integer REFERENCES "tournaments"("id") ON DELETE SET NULL;
