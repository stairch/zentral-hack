-- A partner request creates a sponsor account. The account owns the request and maintains its details in the profile.
ALTER TABLE sponsor_contacts
  ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES users(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS contact_function VARCHAR(100),
  ADD COLUMN IF NOT EXISTS billing_address TEXT,
  ADD COLUMN IF NOT EXISTS billing_email VARCHAR(255),
  ADD COLUMN IF NOT EXISTS billing_reference VARCHAR(100);

CREATE INDEX IF NOT EXISTS idx_sponsor_contacts_user_id ON sponsor_contacts(user_id);

-- When a request reached which status, shown as a timeline in the sponsor's profile
CREATE TABLE IF NOT EXISTS sponsor_contact_status_history (
  id                  UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
  sponsor_contact_id  UUID         NOT NULL REFERENCES sponsor_contacts(id) ON DELETE CASCADE,
  status              VARCHAR(20)  NOT NULL,
  created_at          TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_sponsor_contact_status_history_contact
  ON sponsor_contact_status_history(sponsor_contact_id, created_at);

-- For existing requests only the date they came in is known
INSERT INTO sponsor_contact_status_history (sponsor_contact_id, status, created_at)
SELECT id, 'new', COALESCE(created_at, NOW())
FROM sponsor_contacts sc
WHERE NOT EXISTS (SELECT 1 FROM sponsor_contact_status_history h WHERE h.sponsor_contact_id = sc.id);

-- The status is written in several places, so the database records the history itself
CREATE OR REPLACE FUNCTION record_sponsor_contact_status() RETURNS TRIGGER AS $$
BEGIN
  IF NEW.status IS NOT NULL AND (TG_OP = 'INSERT' OR NEW.status IS DISTINCT FROM OLD.status) THEN
    INSERT INTO sponsor_contact_status_history (sponsor_contact_id, status) VALUES (NEW.id, NEW.status);
  END IF;
  RETURN NULL;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS sponsor_contact_status_history_trigger ON sponsor_contacts;
CREATE TRIGGER sponsor_contact_status_history_trigger
  AFTER INSERT OR UPDATE OF status ON sponsor_contacts
  FOR EACH ROW EXECUTE FUNCTION record_sponsor_contact_status();
