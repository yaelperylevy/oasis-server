// AuditLog model - Database operations for audit logging
const pool = require('../config/database');

class AuditLog {
  /**
   * Create an audit log entry
   */
  static async log(userId, action, resourceType, resourceId, details = {}, ipAddress = null) {
    try {
      await pool.query(
        `INSERT INTO audit_logs (user_id, action, resource_type, resource_id, details, ip_address)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [userId, action, resourceType, resourceId, JSON.stringify(details), ipAddress]
      );
    } catch (error) {
      // Log errors silently to not interrupt main operations
      console.error('Error logging audit trail:', error.message);
    }
  }

  /**
   * Get audit logs for a user
   */
  static async getByUserId(userId, limit = 50, offset = 0) {
    const result = await pool.query(
      `SELECT id, action, resource_type, resource_id, details, created_at
       FROM audit_logs 
       WHERE user_id = $1
       ORDER BY created_at DESC
       LIMIT $2 OFFSET $3`,
      [userId, limit, offset]
    );

    return result.rows;
  }

  /**
   * Get audit logs by action
   */
  static async getByAction(action, limit = 50) {
    const result = await pool.query(
      `SELECT id, user_id, action, resource_type, resource_id, details, created_at
       FROM audit_logs 
       WHERE action = $1
       ORDER BY created_at DESC
       LIMIT $2`,
      [action, limit]
    );

    return result.rows;
  }

  /**
   * Get recent activity
   */
  static async getRecent(limit = 100) {
    const result = await pool.query(
      `SELECT id, user_id, action, resource_type, created_at
       FROM audit_logs 
       ORDER BY created_at DESC
       LIMIT $1`,
      [limit]
    );

    return result.rows;
  }
}

module.exports = AuditLog;
