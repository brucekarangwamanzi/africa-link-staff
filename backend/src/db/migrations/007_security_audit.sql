-- Security Audit Logs: Who, What, When, Target
CREATE TABLE IF NOT EXISTS user_activity_logs (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id           UUID NOT NULL REFERENCES users(id),
  action_description VARCHAR(500) NOT NULL,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
  target_vehicle_id UUID REFERENCES vehicles(id),
  target_sale_id    UUID REFERENCES sales_records(id),
  target_user_id    UUID REFERENCES users(id)
);

CREATE INDEX IF NOT EXISTS idx_user_activity_logs_user ON user_activity_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_user_activity_logs_created ON user_activity_logs(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_user_activity_logs_target_vehicle ON user_activity_logs(target_vehicle_id) WHERE target_vehicle_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_user_activity_logs_target_sale ON user_activity_logs(target_sale_id) WHERE target_sale_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_user_activity_logs_target_user ON user_activity_logs(target_user_id) WHERE target_user_id IS NOT NULL;

COMMENT ON TABLE user_activity_logs IS 'Security audit trail: Who (user_id), What (action_description), When (created_at), Target (vehicle/sale/user)';

-- Seed future companies (Africa Link Cargo, Fast Lane Clearing)
-- Green Road Motors already exists with id a0000000-0000-0000-0000-000000000001
INSERT INTO companies (id, name, slug) VALUES
  ('a0000000-0000-0000-0000-000000000002', 'Africa Link Cargo', 'africa-link-cargo'),
  ('a0000000-0000-0000-0000-000000000003', 'Fast Lane Clearing', 'fast-lane-clearing')
ON CONFLICT (slug) DO NOTHING;
