-- Rate-limit counters are short-lived security state, not business records.
-- Clear legacy unkeyed/SHA-only counters before the application switches to
-- keyed HMAC identifiers. Counters rebuild naturally on the next request.
DELETE FROM rate_limits;

INSERT INTO schema_migrations(version)
VALUES ('007_reset_legacy_rate_limit_counters')
ON CONFLICT (version) DO NOTHING;