-- Keep settled editions on their published terms. A pilot edition can opt in.
CREATE TABLE keko_previous_editions (
 tournament_id integer PRIMARY KEY REFERENCES tournaments(id) ON DELETE CASCADE
);
--> statement-breakpoint
INSERT INTO keko_previous_editions SELECT id FROM tournaments WHERE status='finished';
--> statement-breakpoint
CREATE OR REPLACE VIEW keko_activity AS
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
 SELECT 'club-'||club_id AS wallet,match_id,tournament_id,game_id,won,champion,club_id FROM sides
 UNION ALL
 SELECT 'player-'||rr.player_id,s.match_id,s.tournament_id,s.game_id,s.won,s.champion,s.club_id
 FROM sides s JOIN registration_roster rr ON rr.registration_id=s.reg
 WHERE CASE WHEN s.lineup IS NULL THEN rr.role='starter' ELSE s.lineup @> jsonb_build_array(rr.player_id) END;
--> statement-breakpoint
CREATE VIEW keko_title_wallets AS
 WITH champions AS (
   SELECT DISTINCT tr.tournament_id, tr.club_id
   FROM trophies tr JOIN trophy_types tt ON tt.id=tr.trophy_type_id
   JOIN tournaments t ON t.id=tr.tournament_id
   WHERE tt.code='open_champion' AND tr.revoked_at IS NULL AND t.status='finished'
     AND NOT EXISTS (SELECT 1 FROM keko_previous_editions e WHERE e.tournament_id=t.id)
 )
 SELECT tournament_id, 'club-'||club_id AS wallet FROM champions
 UNION
 SELECT c.tournament_id, a.wallet FROM champions c JOIN keko_activity a USING (tournament_id,club_id)
 WHERE a.wallet LIKE 'player-%';
--> statement-breakpoint
CREATE VIEW keko_reward_balances AS
 SELECT b.*,coalesce(t.titles,0) AS titles FROM keko_balances b
 LEFT JOIN (SELECT wallet,count(*)::int AS titles FROM keko_title_wallets GROUP BY wallet) t USING(wallet);
--> statement-breakpoint
UPDATE support_faq SET answer='Cada serie oficial disputada suma 2 kekos y la primera de cada edición suma 5 más. El título suma 15 kekos al club campeón y 15 a cada jugador que haya disputado al menos una serie oficial con él en esa edición.' WHERE source='/recompensas' AND question='¿Cómo gano puntos en Recompensas?';
