-- Departments per company (for post visibility)
CREATE TABLE IF NOT EXISTS departments (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES companies(id),
  name       VARCHAR(100) NOT NULL,
  UNIQUE(company_id, name)
);

ALTER TABLE users
  ADD COLUMN IF NOT EXISTS department_id UUID REFERENCES departments(id);

CREATE INDEX IF NOT EXISTS idx_departments_company ON departments(company_id);
CREATE INDEX IF NOT EXISTS idx_users_department ON users(department_id);

-- Collaboration post types
CREATE TYPE collaboration_post_type AS ENUM (
  'challenge',
  'help_request',
  'update',
  'announcement'
);

CREATE TYPE collaboration_visibility AS ENUM ('all', 'departments');

CREATE TABLE IF NOT EXISTS collaboration_posts (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id  UUID NOT NULL REFERENCES companies(id),
  author_id   UUID NOT NULL REFERENCES users(id),
  type        collaboration_post_type NOT NULL,
  title       VARCHAR(255),
  body        TEXT NOT NULL,
  visibility  collaboration_visibility NOT NULL DEFAULT 'all',
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS collaboration_post_departments (
  post_id       UUID NOT NULL REFERENCES collaboration_posts(id) ON DELETE CASCADE,
  department_id UUID NOT NULL REFERENCES departments(id),
  PRIMARY KEY (post_id, department_id)
);

CREATE INDEX IF NOT EXISTS idx_collaboration_posts_company_created ON collaboration_posts(company_id, created_at DESC);

-- Notifications (triggered when a post is created)
CREATE TABLE IF NOT EXISTS notifications (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  kind        VARCHAR(50) NOT NULL DEFAULT 'collaboration_post',
  reference_id UUID,
  read_at     TIMESTAMPTZ,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_notifications_user_unread ON notifications(user_id, read_at) WHERE read_at IS NULL;

-- Seed default departments for Green Road Motors
INSERT INTO departments (id, company_id, name) VALUES
  ('d1000000-0000-0000-0000-000000000001', 'a0000000-0000-0000-0000-000000000001', 'Sales'),
  ('d1000000-0000-0000-0000-000000000002', 'a0000000-0000-0000-0000-000000000001', 'Logistics'),
  ('d1000000-0000-0000-0000-000000000003', 'a0000000-0000-0000-0000-000000000001', 'HR'),
  ('d1000000-0000-0000-0000-000000000004', 'a0000000-0000-0000-0000-000000000001', 'Admin'),
  ('d1000000-0000-0000-0000-000000000005', 'a0000000-0000-0000-0000-000000000001', 'General')
ON CONFLICT (company_id, name) DO NOTHING;
