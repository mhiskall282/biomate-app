-- Roles with granular permissions (ADR-0010) and provider integrations managed from the admin dashboard (ADR-0011).
-- Default staff roles are seeded by the application (src/services/roles.js) so their definitions live in one place.

CREATE TABLE roles (
  id text PRIMARY KEY CHECK (id ~ '^[a-z][a-z0-9_]{1,39}$'),
  name text NOT NULL CHECK (char_length(name) BETWEEN 1 AND 60),
  description text NOT NULL DEFAULT '' CHECK (char_length(description) <= 200),
  permissions jsonb NOT NULL DEFAULT '[]'::jsonb,
  system boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX roles_name_key ON roles (lower(name));

INSERT INTO roles (id, name, description, permissions, system) VALUES
  ('admin', 'Super administrator', 'Full control of the platform, including API keys. Always has every permission.', '[]'::jsonb, true),
  ('learner', 'Learner', 'Uses BioMate to learn. No access to administration.', '[]'::jsonb, true);

ALTER TABLE users DROP CONSTRAINT users_role_check;
ALTER TABLE users ADD CONSTRAINT users_role_fkey FOREIGN KEY (role) REFERENCES roles (id);

-- Provider API keys are stored encrypted (AES-256-GCM, key from SETTINGS_ENCRYPTION_KEY); never in plain text.
CREATE TABLE integrations (
  provider text PRIMARY KEY CHECK (provider IN ('openai', 'khaya', 'youtube')),
  secret_ciphertext text,
  secret_last4 text,
  enabled boolean NOT NULL DEFAULT true,
  options jsonb NOT NULL DEFAULT '{}'::jsonb,
  updated_at timestamptz NOT NULL DEFAULT now(),
  updated_by text
);
