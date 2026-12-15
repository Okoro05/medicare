-- Add a platform-wide Super Admin role without changing existing Admin accounts.
DO $$
DECLARE c record;
BEGIN
  FOR c IN
    SELECT conname
    FROM pg_constraint
    WHERE conrelid = 'users'::regclass AND contype = 'c'
      AND pg_get_constraintdef(oid) ILIKE '%role%'
  LOOP
    EXECUTE format('ALTER TABLE users DROP CONSTRAINT %I', c.conname);
  END LOOP;
END $$;
ALTER TABLE users
  ADD CONSTRAINT users_role_check
  CHECK (role IN ('patient','doctor','receptionist','admin','super_admin'));
CREATE INDEX IF NOT EXISTS users_role_active_idx ON users(role,is_active);
INSERT INTO schema_migrations(version) VALUES ('008_super_admin_role') ON CONFLICT DO NOTHING;
