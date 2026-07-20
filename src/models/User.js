// User model - Database operations for users
const pool = require('../config/database');
const bcrypt = require('bcryptjs');
const { NotFoundError, ConflictError } = require('../utils/errors');

class User {
  /**
   * Create a new user
   */
  static async create(email, password, firstName, lastName) {
    const hashedPassword = await bcrypt.hash(password, 10);

    const result = await pool.query(
      `INSERT INTO users (email, password_hash, first_name, last_name)
       VALUES ($1, $2, $3, $4)
       RETURNING id, email, first_name, last_name, created_at`,
      [email, hashedPassword, firstName, lastName]
    );

    return result.rows[0];
  }

  /**
   * Find user by email
   */
  static async findByEmail(email) {
    const result = await pool.query(
      'SELECT * FROM users WHERE email = $1 AND is_active = true',
      [email]
    );

    return result.rows[0] || null;
  }

  /**
   * Find user by ID
   */
  static async findById(id) {
    const result = await pool.query(
      'SELECT id, email, first_name, last_name, created_at, updated_at, last_login, is_active FROM users WHERE id = $1',
      [id]
    );

    if (result.rows.length === 0) {
      throw new NotFoundError('User not found');
    }

    return result.rows[0];
  }

  /**
   * Verify password
   */
  static async verifyPassword(plainPassword, hashedPassword) {
    return bcrypt.compare(plainPassword, hashedPassword);
  }

  /**
   * Update last login
   */
  static async updateLastLogin(userId) {
    const result = await pool.query(
      'UPDATE users SET last_login = CURRENT_TIMESTAMP WHERE id = $1 RETURNING last_login',
      [userId]
    );

    return result.rows[0];
  }

  /**
   * Update user profile
   */
  static async updateProfile(userId, firstName, lastName) {
    const result = await pool.query(
      `UPDATE users 
       SET first_name = COALESCE($2, first_name), 
           last_name = COALESCE($3, last_name),
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $1
       RETURNING id, email, first_name, last_name, updated_at`,
      [userId, firstName, lastName]
    );

    if (result.rows.length === 0) {
      throw new NotFoundError('User not found');
    }

    return result.rows[0];
  }

  /**
   * Delete user (soft delete - set is_active to false)
   */
  static async delete(userId) {
    const result = await pool.query(
      'UPDATE users SET is_active = false WHERE id = $1 RETURNING id',
      [userId]
    );

    if (result.rows.length === 0) {
      throw new NotFoundError('User not found');
    }

    return result.rows[0];
  }
}

module.exports = User;
