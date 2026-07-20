// NhiTicket model - Database operations for NHI tickets/findings
const pool = require('../config/database');
const { NotFoundError } = require('../utils/errors');

class NhiTicket {
  /**
   * Create an NHI ticket. Call this only after the Jira issue has been
   * created successfully, passing its key/id, so a failed Jira call never
   * leaves behind a local ticket with no corresponding Jira issue.
   */
  static async create(userId, jiraIntegrationId, jiraProjectKey, title, description, findingType, severity, createdViaApi = false, jiraIssueKey = null, jiraIssueId = null, jiraUrl = null) {
    const result = await pool.query(
      `INSERT INTO nhi_tickets
       (user_id, jira_integration_id, jira_project_key, title, description, finding_type, severity, created_via_api, jira_issue_key, jira_issue_id, jira_url)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
       RETURNING id, user_id, jira_integration_id, jira_project_key, title, jira_issue_key, jira_issue_id, jira_url, created_at`,
      [userId, jiraIntegrationId, jiraProjectKey, title, description, findingType, severity, createdViaApi, jiraIssueKey, jiraIssueId, jiraUrl]
    );

    return result.rows[0];
  }

  /**
   * Get ticket by ID
   */
  static async findById(ticketId, userId) {
    const result = await pool.query(
      `SELECT * FROM nhi_tickets 
       WHERE id = $1 AND user_id = $2`,
      [ticketId, userId]
    );

    if (result.rows.length === 0) {
      throw new NotFoundError('Ticket not found');
    }

    return result.rows[0];
  }

  /**
   * Get recent tickets for a user in a specific project
   * @param {string} userId - User ID
   * @param {string} jiraIntegrationId - Jira integration ID (optional filter)
   * @param {string} projectKey - Jira project key (optional filter)
   * @param {number} limit - Number of tickets to return
   */
  static async getRecent(userId, jiraIntegrationId = null, projectKey = null, limit = 10) {
    let query = `SELECT id, title, jira_issue_key, jira_url, jira_project_key, created_at, severity, finding_type
                 FROM nhi_tickets
                 WHERE user_id = $1`;
    const values = [userId];
    let paramCount = 2;

    if (jiraIntegrationId) {
      query += ` AND jira_integration_id = $${paramCount}`;
      values.push(jiraIntegrationId);
      paramCount++;
    }

    if (projectKey) {
      query += ` AND jira_project_key = $${paramCount}`;
      values.push(projectKey);
      paramCount++;
    }

    query += ` ORDER BY created_at DESC LIMIT $${paramCount}`;
    values.push(limit);

    const result = await pool.query(query, values);
    return result.rows;
  }

  /**
   * Get tickets by integration
   */
  static async getByIntegration(userId, jiraIntegrationId, limit = 10) {
    const result = await pool.query(
      `SELECT id, title, jira_issue_key, jira_url, jira_project_key, created_at, severity, finding_type
       FROM nhi_tickets
       WHERE user_id = $1 AND jira_integration_id = $2
       ORDER BY created_at DESC
       LIMIT $3`,
      [userId, jiraIntegrationId, limit]
    );

    return result.rows;
  }

  /**
   * Get tickets by project
   */
  static async getByProject(userId, projectKey, limit = 10) {
    const result = await pool.query(
      `SELECT id, title, jira_issue_key, jira_url, jira_project_key, created_at, severity, finding_type
       FROM nhi_tickets
       WHERE user_id = $1 AND jira_project_key = $2
       ORDER BY created_at DESC
       LIMIT $3`,
      [userId, projectKey, limit]
    );

    return result.rows;
  }

  /**
   * Count tickets for a user
   */
  static async countByUser(userId) {
    const result = await pool.query(
      'SELECT COUNT(*) as count FROM nhi_tickets WHERE user_id = $1',
      [userId]
    );

    return parseInt(result.rows[0].count, 10);
  }
}

module.exports = NhiTicket;
