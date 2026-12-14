CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE IF NOT EXISTS users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  full_name varchar(160) NOT NULL,
  email varchar(255) NOT NULL UNIQUE,
  phone varchar(32),
  password_hash text NOT NULL,
  role varchar(24) NOT NULL CHECK (role IN ('patient','doctor','receptionist','admin','super_admin')),
  is_active boolean NOT NULL DEFAULT true,
  email_verified_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS departments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name varchar(120) NOT NULL UNIQUE,
  slug varchar(140) NOT NULL UNIQUE,
  description text NOT NULL DEFAULT '',
  icon varchar(40) NOT NULL DEFAULT 'activity',
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS doctors (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid UNIQUE REFERENCES users(id) ON DELETE SET NULL,
  department_id uuid NOT NULL REFERENCES departments(id) ON DELETE RESTRICT,
  full_name varchar(160) NOT NULL,
  email varchar(255),
  phone varchar(32),
  specialization varchar(160) NOT NULL,
  bio text NOT NULL DEFAULT '',
  experience_years integer NOT NULL DEFAULT 0 CHECK (experience_years BETWEEN 0 AND 70),
  consultation_fee numeric(12,2) NOT NULL DEFAULT 0 CHECK (consultation_fee >= 0),
  profile_image_url text,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS doctor_availability (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  doctor_id uuid NOT NULL REFERENCES doctors(id) ON DELETE CASCADE,
  day_of_week smallint NOT NULL CHECK (day_of_week BETWEEN 0 AND 6),
  start_time time NOT NULL,
  end_time time NOT NULL,
  slot_minutes smallint NOT NULL DEFAULT 30 CHECK (slot_minutes BETWEEN 10 AND 120),
  is_active boolean NOT NULL DEFAULT true,
  CHECK (end_time > start_time),
  UNIQUE (doctor_id, day_of_week, start_time, end_time)
);

CREATE TABLE IF NOT EXISTS appointments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_reference varchar(24) NOT NULL UNIQUE,
  patient_id uuid NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  doctor_id uuid NOT NULL REFERENCES doctors(id) ON DELETE RESTRICT,
  department_id uuid NOT NULL REFERENCES departments(id) ON DELETE RESTRICT,
  appointment_date date NOT NULL,
  appointment_time time NOT NULL,
  reason varchar(180) NOT NULL,
  patient_message text NOT NULL DEFAULT '',
  status varchar(24) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','confirmed','checked_in','completed','cancelled','no_show')),
  cancellation_reason text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (appointment_date >= CURRENT_DATE - 365)
);

CREATE UNIQUE INDEX IF NOT EXISTS appointments_active_slot_unique
ON appointments(doctor_id, appointment_date, appointment_time)
WHERE status IN ('pending','confirmed','checked_in');

CREATE INDEX IF NOT EXISTS appointments_patient_date_idx ON appointments(patient_id, appointment_date DESC);
CREATE INDEX IF NOT EXISTS appointments_doctor_date_idx ON appointments(doctor_id, appointment_date, appointment_time);
CREATE INDEX IF NOT EXISTS appointments_status_date_idx ON appointments(status, appointment_date);

CREATE TABLE IF NOT EXISTS appointment_memos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  appointment_id uuid NOT NULL REFERENCES appointments(id) ON DELETE CASCADE,
  author_id uuid NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  body text NOT NULL CHECK (char_length(body) BETWEEN 1 AND 5000),
  visibility varchar(20) NOT NULL DEFAULT 'staff_only' CHECK (visibility IN ('staff_only','patient_visible')),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS appointment_memos_appointment_idx ON appointment_memos(appointment_id, created_at DESC);

CREATE TABLE IF NOT EXISTS sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token_hash char(64) NOT NULL UNIQUE,
  expires_at timestamptz NOT NULL,
  revoked_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS sessions_user_active_idx ON sessions(user_id, expires_at) WHERE revoked_at IS NULL;

CREATE TABLE IF NOT EXISTS rate_limits (
  rate_key varchar(180) PRIMARY KEY,
  window_started_at timestamptz NOT NULL,
  request_count integer NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS audit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_user_id uuid REFERENCES users(id) ON DELETE SET NULL,
  action varchar(100) NOT NULL,
  entity_type varchar(80) NOT NULL,
  entity_id uuid,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS audit_logs_created_idx ON audit_logs(created_at DESC);
CREATE INDEX IF NOT EXISTS audit_logs_actor_idx ON audit_logs(actor_user_id, created_at DESC);

INSERT INTO departments (name,slug,description,icon) VALUES
('Cardiology','cardiology','Heart and cardiovascular care, assessment and treatment.','heart-pulse'),
('Neurology','neurology','Diagnosis and care for conditions affecting the brain and nervous system.','brain'),
('Orthopedics','orthopedics','Bone, joint, muscle and mobility care.','bone'),
('Ophthalmology','ophthalmology','Eye examinations and vision care.','eye'),
('Pediatrics','pediatrics','Healthcare for infants, children and adolescents.','baby'),
('General Medicine','general-medicine','Primary care, preventive health and routine consultations.','stethoscope'),
('Dermatology','dermatology','Medical care for skin, hair and nail conditions.','scan-face'),
('General Surgery','general-surgery','Surgical consultations and specialist assessment.','activity')
ON CONFLICT (slug) DO NOTHING;

CREATE OR REPLACE FUNCTION set_updated_at() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END;
$$;
DROP TRIGGER IF EXISTS users_set_updated_at ON users;
CREATE TRIGGER users_set_updated_at BEFORE UPDATE ON users FOR EACH ROW EXECUTE FUNCTION set_updated_at();
DROP TRIGGER IF EXISTS doctors_set_updated_at ON doctors;
CREATE TRIGGER doctors_set_updated_at BEFORE UPDATE ON doctors FOR EACH ROW EXECUTE FUNCTION set_updated_at();
DROP TRIGGER IF EXISTS appointments_set_updated_at ON appointments;
CREATE TRIGGER appointments_set_updated_at BEFORE UPDATE ON appointments FOR EACH ROW EXECUTE FUNCTION set_updated_at();