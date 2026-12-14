-- Rate-limit identifiers are ephemeral. Hash existing keys before the
-- application switches to SHA-256 identifiers so raw IP/account-derived keys
-- are not retained in the database.
UPDATE rate_limits
SET rate_key = encode(digest(rate_key, 'sha256'), 'hex')
WHERE rate_key !~ '^[0-9a-f]{64}$';

CREATE INDEX IF NOT EXISTS rate_limits_window_started_idx
  ON rate_limits(window_started_at);

INSERT INTO schema_migrations(version)
VALUES ('006_hashed_rate_limit_keys')
ON CONFLICT (version) DO NOTHING;
