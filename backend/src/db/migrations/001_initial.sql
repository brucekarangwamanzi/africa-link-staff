-- Companies (multi-tenant)
CREATE TABLE IF NOT EXISTS companies (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name       VARCHAR(255) NOT NULL,
  slug       VARCHAR(100) UNIQUE NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Roles with hierarchy level (1 = highest privilege)
CREATE TABLE IF NOT EXISTS roles (
  id    SMALLINT PRIMARY KEY,
  name  VARCHAR(50) UNIQUE NOT NULL,
  level SMALLINT NOT NULL UNIQUE,
  CONSTRAINT level_positive CHECK (level >= 1)
);

INSERT INTO roles (id, name, level) VALUES
  (1, 'Super Admin (HQ)', 1),
  (2, 'Country Admin', 2),
  (3, 'Manager', 3),
  (4, 'HR/Admin', 4),
  (5, 'Inventory/Logistics Officer', 5),
  (6, 'China Stock Uploader', 6),
  (7, 'Sales Agent', 7),
  (8, 'Other Staff', 8)
ON CONFLICT (id) DO NOTHING;

-- Users
CREATE TABLE IF NOT EXISTS users (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id        UUID NOT NULL REFERENCES companies(id),
  name              VARCHAR(255) NOT NULL,
  email             VARCHAR(255) NOT NULL,
  password_hash     VARCHAR(255) NOT NULL,
  role_id           SMALLINT NOT NULL REFERENCES roles(id),
  assigned_country  VARCHAR(100) NOT NULL,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(company_id, email)
);

CREATE INDEX IF NOT EXISTS idx_users_company_role ON users(company_id, role_id);
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);

-- Seed Green Road Motors if not exists
INSERT INTO companies (id, name, slug) VALUES
  ('a0000000-0000-0000-0000-000000000001', 'Green Road Motors', 'green-road-motors')
ON CONFLICT (slug) DO NOTHING;
