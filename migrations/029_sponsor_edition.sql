-- The hackathon a sponsor belongs to (year), so new logos are not mixed with those of earlier events
ALTER TABLE sponsor_contacts ADD COLUMN IF NOT EXISTS edition SMALLINT;

-- The event takes place in October, requests from November on are for the next year
UPDATE sponsor_contacts
SET edition = EXTRACT(YEAR FROM COALESCE(created_at, TIMESTAMP '2026-01-01') + INTERVAL '2 months')
WHERE edition IS NULL;

ALTER TABLE sponsor_contacts
  ALTER COLUMN edition SET DEFAULT EXTRACT(YEAR FROM NOW() + INTERVAL '2 months'),
  ALTER COLUMN edition SET NOT NULL;
