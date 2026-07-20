// JiraIntegration model - Database operations for Jira configurations
const pool = require('../config/database');
const { encrypt, decrypt } = require('../utils/encryption');
const { NotFoundError, ConflictError } = require('../utils/errors');

class JiraIntegration {
  /**
   * Create Jira integration for a user
   */
  static async create(userId, jiraInstanceUrl, jiraApiToken, jiraEmail, defaultProjectKey) {
    const existing = await pool.query(
      `SELECT id FROM jira_integrations
       WHERE user_id = $1 AND jira_instance_url = $2 AND is_active = true`,
      [userId, jiraInstanceUrl]
    );

    if (existing.rows.length > 0) {
      throw new ConflictError('You already have an active Jira integration for this instance URL');
    }

    const encryptedToken = encrypt(jiraApiToken);

    const result = await pool.query(
      `INSERT INTO jira_integrations 
       (user_id, jira_instance_url, jira_api_token, jira_email, default_project_key)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id, user_id, jira_instance_url, jira_email, default_project_key, created_at`,
      [userId, jiraInstanceUrl, encryptedToken, jiraEmail, defaultProjectKey]
    );

    return result.rows[0];
  }

  /**
   * Find integration by ID (with decrypted token)
   */
  static async findById(integrationId, userId) {
    const result = await pool.query(
      `SELECT * FROM jira_integrations 
       WHERE id = $1 AND user_id = $2 AND is_active = true`,
      [integrationId, userId]
    );

    if (result.rows.length === 0) {
      throw new NotFoundError('Jira integration not found');
    }

    const integration = result.rows[0];
    integration.jira_api_token = decrypt(integration.jira_api_token);
    return integration;
  }

  /**
   * Find all integrations for a user
   */
  static async findByUserId(userId) {
    const result = await pool.query(
      `SELECT id, user_id, jira_instance_url, jira_email, default_project_key, created_at, is_active
       FROM jira_integrations 
       WHERE user_id = $1 AND is_active = true
       ORDER BY created_at DESC`,
      [userId]
    );

    return result.rows;
  }

  /**
   * Get integration with decrypted token for API calls
   */
  static async getForApiCall(integrationId, userId) {
    const result = await pool.query(
      `SELECT * FROM jira_integrations 
       WHERE id = $1 AND user_id = $2 AND is_active = true`,
      [integrationId, userId]
    );

    if (result.rows.length === 0) {
      throw new NotFoundError('Jira integration not found');
    }

    const integration = result.rows[0];
    integration.jira_api_token = decrypt(integration.jira_api_token);
    return integration;
  }

  /**
   * Update Jira integration
   */
  static async update(integrationId, userId, updates) {
    let query = 'UPDATE jira_integrations SET ';
    const values = [];
    let paramCount = 1;

    Object.entries(updates).forEach(([key, value], index) => {
      if (index > 0) query += ', ';
      
      if (key === 'jira_api_token') {
        query += `${key} = $${paramCount}`;
        values.push(encrypt(value));
      } else {
        query += `${key} = $${paramCount}`;
        values.push(value);
      }
      paramCount++;
    });

    query += `, updated_at = CURRENT_TIMESTAMP WHERE id = $${paramCount} AND user_id = $${paramCount + 1}
              RETURNING id, user_id, jira_instance_url, jira_email, default_project_key, updated_at`;
    
    values.push(integrationId, userId);

    const result = await pool.query(query, values);

    if (result.rows.length === 0) {
      throw new NotFoundError('Jira integration not found');
    }

    return result.rows[0];
  }

  /**
   * Deactivate integration
   */
  static async deactivate(integrationId, userId) {
    const result = await pool.query(
      `UPDATE jira_integrations SET is_active = false WHERE id = $1 AND user_id = $2
       RETURNING id`,
      [integrationId, userId]
    );

    if (result.rows.length === 0) {
      throw new NotFoundError('Jira integration not found');
    }

    return result.rows[0];
  }

  /**
   * Check if user has active integration
   */
  static async hasActiveIntegration(userId) {
    const result = await pool.query(
      `SELECT COUNT(*) as count FROM jira_integrations 
       WHERE user_id = $1 AND is_active = true`,
      [userId]
    );

    return result.rows[0].count > 0;
  }
}

module.exports = JiraIntegration;
