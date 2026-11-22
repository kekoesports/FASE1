ALTER TABLE rules ADD COLUMN scope text NOT NULL DEFAULT 'game' CHECK (scope IN ('game','tournament'));
--> statement-breakpoint
WITH moved AS (
 UPDATE rules r SET scope='tournament'
 WHERE r.version ~ '^1-[a-f0-9]{8}$' AND EXISTS (SELECT 1 FROM tournaments t WHERE t.rules_id=r.id)
 RETURNING id
)
INSERT INTO audit_log(action,entity,entity_id,data)
SELECT 'rule_scope_repaired','rules',m.id,jsonb_build_object('scope','tournament','editions',(SELECT jsonb_agg(t.id) FROM tournaments t WHERE t.rules_id=m.id)) FROM moved m;
