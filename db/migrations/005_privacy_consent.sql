ALTER TABLE users
  ADD COLUMN IF NOT EXISTS privacy_notice_version varchar(40),
  ADD COLUMN IF NOT EXISTS privacy_consent_at timestamptz;

CREATE INDEX IF NOT EXISTS users_privacy_consent_idx
  ON users(privacy_consent_at)
  WHERE privacy_consent_at IS NOT NULL;

INSERT INTO schema_migrations(version)
VALUES ('005_privacy_consent')
ON CONFLICT DO NOTHING;
