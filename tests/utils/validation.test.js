// Tests for validation utilities
const { validate, registerSchema, loginSchema, jiraIntegrationSchema, createTicketSchema } = require('../../src/utils/validation');

describe('Validation Utils', () => {
  describe('registerSchema', () => {
    it('should validate correct registration data', () => {
      const data = {
        email: 'user@example.com',
        password: 'secure_password_123',
        first_name: 'John',
        last_name: 'Doe',
      };
      const { error } = validate(data, registerSchema);
      expect(error).toBeUndefined();
    });

    it('should reject invalid email', () => {
      const data = {
        email: 'invalid-email',
        password: 'secure_password_123',
      };
      const { error } = validate(data, registerSchema);
      expect(error).toBeDefined();
    });

    it('should reject short password', () => {
      const data = {
        email: 'user@example.com',
        password: 'short',
      };
      const { error } = validate(data, registerSchema);
      expect(error).toBeDefined();
    });

    it('should require email and password', () => {
      const data = { first_name: 'John' };
      const { error } = validate(data, registerSchema);
      expect(error).toBeDefined();
    });
  });

  describe('loginSchema', () => {
    it('should validate correct login data', () => {
      const data = {
        email: 'user@example.com',
        password: 'password123',
      };
      const { error } = validate(data, loginSchema);
      expect(error).toBeUndefined();
    });

    it('should reject invalid email format', () => {
      const data = {
        email: 'not-an-email',
        password: 'password123',
      };
      const { error } = validate(data, loginSchema);
      expect(error).toBeDefined();
    });
  });

  describe('jiraIntegrationSchema', () => {
    it('should validate correct integration data', () => {
      const data = {
        jira_instance_url: 'https://company.atlassian.net',
        jira_api_token: 'ATATT3xFfGF0_DK-l8O1234567890',
        jira_email: 'admin@company.com',
        default_project_key: 'PROJ',
      };
      const { error } = validate(data, jiraIntegrationSchema);
      expect(error).toBeUndefined();
    });

    it('should reject invalid URL', () => {
      const data = {
        jira_instance_url: 'not-a-url',
        jira_api_token: 'token123',
        jira_email: 'admin@company.com',
      };
      const { error } = validate(data, jiraIntegrationSchema);
      expect(error).toBeDefined();
    });

    it('should make default_project_key optional', () => {
      const data = {
        jira_instance_url: 'https://company.atlassian.net',
        jira_api_token: 'token123',
        jira_email: 'admin@company.com',
      };
      const { error, value } = validate(data, jiraIntegrationSchema);
      expect(error).toBeUndefined();
      expect(value.default_project_key).toBeUndefined();
    });
  });

  describe('createTicketSchema', () => {
    it('should validate correct ticket data', () => {
      const data = {
        jira_integration_id: '550e8400-e29b-41d4-a716-446655440000',
        jira_project_key: 'PROJ',
        title: 'Stale Service Account: svc-deploy-prod',
        description: 'This account has been inactive for 90 days',
        finding_type: 'stale_account',
        severity: 'high',
      };
      const { error } = validate(data, createTicketSchema);
      expect(error).toBeUndefined();
    });

    it('should require title', () => {
      const data = {
        jira_integration_id: '550e8400-e29b-41d4-a716-446655440000',
        jira_project_key: 'PROJ',
      };
      const { error } = validate(data, createTicketSchema);
      expect(error).toBeDefined();
    });

    it('should validate severity enum', () => {
      const data = {
        jira_integration_id: '550e8400-e29b-41d4-a716-446655440000',
        jira_project_key: 'PROJ',
        title: 'Test',
        severity: 'invalid_severity',
      };
      const { error } = validate(data, createTicketSchema);
      expect(error).toBeDefined();
    });
  });
});
