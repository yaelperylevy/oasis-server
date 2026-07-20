// Authentication and authorization middleware
const jwt = require('jsonwebtoken');
const { AuthenticationError, AuthorizationError } = require('../utils/errors');

/**
 * Middleware to verify JWT token
 */
const verifyToken = (req, res, next) => {
  const token = req.headers.authorization?.split(' ')[1];

  if (!token) {
    return next(new AuthenticationError('No token provided'));
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'your-secret-key-change-in-production');
    req.user = decoded;
    next();
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      return next(new AuthenticationError('Token expired'));
    }
    next(new AuthenticationError('Invalid token'));
  }
};

/**
 * Middleware to verify API key for external endpoints
 * Expects: Authorization: Bearer <api-key>
 */
const verifyApiKey = async (req, res, next) => {
  const apiKey = req.headers.authorization?.split(' ')[1];

  if (!apiKey) {
    return next(new AuthenticationError('API key required'));
  }

  try {
    const { hashValue } = require('../utils/encryption');
    const keyHash = hashValue(apiKey);

    const pool = require('../config/database');
    const result = await pool.query(
      `SELECT id, user_id, is_active, expires_at FROM api_keys 
       WHERE key_hash = $1 AND is_active = true`,
      [keyHash]
    );

    if (result.rows.length === 0) {
      return next(new AuthenticationError('Invalid API key'));
    }

    const apiKeyRecord = result.rows[0];

    if (apiKeyRecord.expires_at && new Date(apiKeyRecord.expires_at) < new Date()) {
      return next(new AuthenticationError('API key expired'));
    }

    // Update last_used timestamp
    await pool.query(
      'UPDATE api_keys SET last_used = CURRENT_TIMESTAMP WHERE id = $1',
      [apiKeyRecord.id]
    );

    req.user = { id: apiKeyRecord.user_id, isApiKey: true };
    next();
  } catch (error) {
    next(error);
  }
};

/**
 * Middleware to require authentication
 */
const requireAuth = (req, res, next) => {
  if (!req.user || !req.user.id) {
    return next(new AuthenticationError('Authentication required'));
  }
  next();
};

module.exports = {
  verifyToken,
  verifyApiKey,
  requireAuth,
};
