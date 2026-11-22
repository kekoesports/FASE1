CREATE TABLE tournament_referees (
 tournament_id integer NOT NULL REFERENCES tournaments(id) ON DELETE CASCADE,
 user_id integer NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 PRIMARY KEY(tournament_id,user_id)
);
--> statement-breakpoint
CREATE VIEW fase1_members AS
 SELECT u.id FROM users u WHERE u.role IN ('staff','admin')
 OR EXISTS (SELECT 1 FROM creator_profiles cp WHERE cp.user_id=u.id AND cp.status='approved')
 OR EXISTS (SELECT 1 FROM players p JOIN club_members cm ON cm.player_id=p.id
 JOIN clubs c ON c.id=cm.club_id WHERE p.user_id=u.id AND cm.left_at IS NULL AND c.admission='approved');
--> statement-breakpoint
CREATE VIEW keko_activity AS
 WITH sides AS (
 SELECT m.id AS match_id,t.id AS tournament_id,t.game_id,r.club_id,r.id AS reg,
 m.winner_reg_id=r.id AS won,
 (m.winner_reg_id=r.id AND m.next_match_id IS NULL AND m.stage IN ('knockout','final') AND t.status='finished') AS champion,
 CASE WHEN m.prep->>'a'=m.reg_a_id::text AND m.prep->>'b'=m.reg_b_id::text
 THEN m.prep->'lineups'->r.id::text END AS lineup
 FROM matches m JOIN tournaments t ON t.id=m.tournament_id
 JOIN registrations r ON r.id IN (m.reg_a_id,m.reg_b_id)
 WHERE m.status='official' AND m.reg_a_id IS NOT NULL AND m.reg_b_id IS NOT NULL
 AND NOT EXISTS (SELECT 1 FROM server_rooms sr WHERE sr.match_id=m.id AND sr.state IN ('forfeit_a','forfeit_b'))
 )
 SELECT 'club-'||club_id AS wallet,match_id,tournament_id,game_id,won,champion FROM sides
 UNION ALL
 SELECT 'player-'||rr.player_id,s.match_id,s.tournament_id,s.game_id,s.won,s.champion
 FROM sides s JOIN registration_roster rr ON rr.registration_id=s.reg
 WHERE CASE WHEN s.lineup IS NULL THEN rr.role='starter' ELSE s.lineup @> jsonb_build_array(rr.player_id) END;
--> statement-breakpoint
CREATE TABLE keko_opening_bonus (wallet text PRIMARY KEY, amount integer NOT NULL);
--> statement-breakpoint
INSERT INTO keko_opening_bonus(wallet,amount)
 SELECT wallet,sum(n)::int FROM (
 SELECT wallet,count(DISTINCT match_id) FILTER (WHERE won)*3 + count(DISTINCT tournament_id) FILTER (WHERE champion)*15 AS n
 FROM keko_activity GROUP BY wallet
 UNION ALL SELECT 'player-'||player_id,total FROM daily_visits
 ) old GROUP BY wallet HAVING sum(n)>0;
--> statement-breakpoint
CREATE VIEW keko_balances AS
 WITH owners AS (SELECT 'player-'||id AS wallet,created_at AS since FROM players UNION ALL SELECT 'club-'||id,created_at FROM clubs),
 activity AS (SELECT wallet,count(DISTINCT match_id)::int AS played,count(DISTINCT tournament_id)::int AS events,
 count(DISTINCT game_id)::int AS games FROM keko_activity GROUP BY wallet),
 claims AS (SELECT wallet,sum(cost)::int AS spent FROM redemptions WHERE status<>'cancelled' GROUP BY wallet)
 SELECT o.wallet,o.since,coalesce(a.played,0) AS played,coalesce(a.events,0) AS events,
 coalesce(a.games,0) AS games,coalesce(b.amount,0) AS legacy,coalesce(c.spent,0) AS spent
 FROM owners o LEFT JOIN activity a USING(wallet) LEFT JOIN keko_opening_bonus b USING(wallet) LEFT JOIN claims c USING(wallet);
--> statement-breakpoint
UPDATE support_faq SET answer='Cada serie oficial disputada suma 2 kekos y la primera serie de cada torneo suma otros 5. Puedes consultar tu saldo y el ranking dentro del área de miembros.'
 WHERE source='/recompensas' AND question='¿Cómo gano puntos en Recompensas?';
