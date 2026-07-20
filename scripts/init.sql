-- Initialize database schema for IdentityHub Jira Integration

-- Users table
CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email VARCHAR(255) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  first_name VARCHAR(100),
  last_name VARCHAR(100),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  last_login TIMESTAMP,
  is_active BOOLEAN DEFAULT true
);

-- Jira Integration Configuration table
CREATE TABLE IF NOT EXISTS jira_integrations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  jira_instance_url VARCHAR(500) NOT NULL,
  jira_api_token TEXT NOT NULL, -- encrypted
  jira_email VARCHAR(255) NOT NULL,
  default_project_key VARCHAR(50),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  is_active BOOLEAN DEFAULT true
);

-- Only active integrations need to be unique per user+instance;
-- a deactivated row must not block re-adding the same instance.
CREATE UNIQUE INDEX IF NOT EXISTS idx_unique_active_jira_integration
  ON jira_integrations(user_id, jira_instance_url)
  WHERE is_active = true;

-- NHI Tickets (findings created via the app or API)
CREATE TABLE IF NOT EXISTS nhi_tickets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  jira_integration_id UUID NOT NULL REFERENCES jira_integrations(id) ON DELETE CASCADE,
  jira_issue_key VARCHAR(50),
  jira_issue_id VARCHAR(50),
  jira_url TEXT,
  jira_project_key VARCHAR(50) NOT NULL,
  title VARCHAR(500) NOT NULL,
  description TEXT,
  finding_type VARCHAR(100), -- e.g., "stale_account", "overprivileged_key", "expiring_credential"
  severity VARCHAR(50), -- e.g., "critical", "high", "medium", "low"
  external_source BOOLEAN DEFAULT false, -- true if created via external API
  created_via_api BOOLEAN DEFAULT false,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- API Keys for external integrations
CREATE TABLE IF NOT EXISTS api_keys (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  key_hash VARCHAR(255) NOT NULL,
  name VARCHAR(255) NOT NULL,
  last_used TIMESTAMP,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  is_active BOOLEAN DEFAULT true,
  expires_at TIMESTAMP
);

-- Audit Log for tracking actions
CREATE TABLE IF NOT EXISTS audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE SET NULL,
  action VARCHAR(100) NOT NULL,
  resource_type VARCHAR(100),
  resource_id VARCHAR(100),
  details JSONB,
  ip_address VARCHAR(45),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
CREATE INDEX IF NOT EXISTS idx_jira_integrations_user_id ON jira_integrations(user_id);
CREATE INDEX IF NOT EXISTS idx_nhi_tickets_user_id ON nhi_tickets(user_id);
CREATE INDEX IF NOT EXISTS idx_nhi_tickets_jira_integration_id ON nhi_tickets(jira_integration_id);
CREATE INDEX IF NOT EXISTS idx_nhi_tickets_created_at ON nhi_tickets(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_api_keys_user_id ON api_keys(user_id);
CREATE INDEX IF NOT EXISTS idx_api_keys_key_hash ON api_keys(key_hash);
CREATE INDEX IF NOT EXISTS idx_audit_logs_user_id ON audit_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_created_at ON audit_logs(created_at DESC);
