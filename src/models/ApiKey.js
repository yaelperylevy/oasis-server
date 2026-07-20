// ApiKey model - Database operations for API keys
const pool = require('../config/database');
const { generateApiKey, hashValue } = require('../utils/encryption');
const { NotFoundError } = require('../utils/errors');

class ApiKey {
  /**
   * Create a new API key for a user
   */
  static async create(userId, name, expiresAt = null) {
    const key = generateApiKey();
    const keyHash = hashValue(key);

    const result = await pool.query(
      `INSERT INTO api_keys (user_id, key_hash, name, expires_at)
       VALUES ($1, $2, $3, $4)
       RETURNING id, name, created_at, expires_at`,
      [userId, keyHash, name, expiresAt]
    );

    const record = result.rows[0];
    // Return only once - never store the key again
    return {
      id: record.id,
      key, // This should only be shown once to the user
      name: record.name,
      created_at: record.created_at,
      expires_at: record.expires_at,
    };
  }

  /**
   * Get all API keys for a user (without the key itself)
   */
  static async getByUserId(userId) {
    const result = await pool.query(
      `SELECT id, name, last_used, created_at, is_active, expires_at
       FROM api_keys 
       WHERE user_id = $1
       ORDER BY created_at DESC`,
      [userId]
    );

    return result.rows;
  }

  /**
   * Get a specific API key by ID
   */
  static async getById(apiKeyId, userId) {
    const result = await pool.query(
      `SELECT id, name, last_used, created_at, is_active, expires_at
       FROM api_keys 
       WHERE id = $1 AND user_id = $2`,
      [apiKeyId, userId]
    );

    if (result.rows.length === 0) {
      throw new NotFoundError('API key not found');
    }

    return result.rows[0];
  }

  /**
   * Deactivate an API key
   */
  static async deactivate(apiKeyId, userId) {
    const result = await pool.query(
      `UPDATE api_keys 
       SET is_active = false 
       WHERE id = $1 AND user_id = $2
       RETURNING id`,
      [apiKeyId, userId]
    );

    if (result.rows.length === 0) {
      throw new NotFoundError('API key not found');
    }

    return result.rows[0];
  }

  /**
   * Delete an API key
   */
  static async delete(apiKeyId, userId) {
    const result = await pool.query(
      `DELETE FROM api_keys 
       WHERE id = $1 AND user_id = $2
       RETURNING id`,
      [apiKeyId, userId]
    );

    if (result.rows.length === 0) {
      throw new NotFoundError('API key not found');
    }

    return result.rows[0];
  }

  /**
   * Count active API keys for a user
   */
  static async countActive(userId) {
    const result = await pool.query(
      `SELECT COUNT(*) as count FROM api_keys 
       WHERE user_id = $1 AND is_active = true`,
      [userId]
    );

    return parseInt(result.rows[0].count, 10);
  }
}

module.exports = ApiKey;
