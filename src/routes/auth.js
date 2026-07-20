// Authentication routes
const express = require('express');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const AuditLog = require('../models/AuditLog');
const { validate, registerSchema, loginSchema } = require('../utils/validation');
const { AuthenticationError, ValidationError, ConflictError } = require('../utils/errors');
const { verifyToken, requireAuth } = require('../middleware/auth');

const router = express.Router();

/**
 * POST /api/auth/register
 * Register a new user
 */
router.post('/register', async (req, res, next) => {
  try {
    const { error, value } = validate(req.body, registerSchema);

    if (error) {
      const errors = error.details.reduce((acc, detail) => {
        acc[detail.path[0]] = detail.message;
        return acc;
      }, {});
      throw new ValidationError('Validation failed', errors);
    }

    // Check if user already exists
    const existingUser = await User.findByEmail(value.email);
    if (existingUser) {
      throw new ConflictError('User with this email already exists');
    }

    const user = await User.create(
      value.email,
      value.password,
      value.first_name,
      value.last_name
    );

    await AuditLog.log(user.id, 'USER_REGISTERED', 'user', user.id, {}, req.ip);

    res.status(201).json({
      success: true,
      statusCode: 201,
      message: 'User registered successfully',
      data: {
        id: user.id,
        email: user.email,
        first_name: user.first_name,
        last_name: user.last_name,
      },
    });
  } catch (error) {
    next(error);
  }
});

/**
 * POST /api/auth/login
 * Login user and return JWT token
 */
router.post('/login', async (req, res, next) => {
  try {
    const { error, value } = validate(req.body, loginSchema);

    if (error) {
      const errors = error.details.reduce((acc, detail) => {
        acc[detail.path[0]] = detail.message;
        return acc;
      }, {});
      throw new ValidationError('Validation failed', errors);
    }

    const user = await User.findByEmail(value.email);
    if (!user) {
      throw new AuthenticationError('Invalid email or password');
    }

    const isPasswordValid = await User.verifyPassword(value.password, user.password_hash);
    if (!isPasswordValid) {
      throw new AuthenticationError('Invalid email or password');
    }

    // Update last login
    await User.updateLastLogin(user.id);

    // Generate JWT token
    const token = jwt.sign(
      { id: user.id, email: user.email },
      process.env.JWT_SECRET || 'your-secret-key-change-in-production',
      { expiresIn: process.env.JWT_EXPIRY || '24h' }
    );

    await AuditLog.log(user.id, 'USER_LOGIN', 'user', user.id, {}, req.ip);

    res.status(200).json({
      success: true,
      statusCode: 200,
      message: 'Login successful',
      data: {
        id: user.id,
        email: user.email,
        first_name: user.first_name,
        last_name: user.last_name,
        token,
      },
    });
  } catch (error) {
    next(error);
  }
});

/**
 * POST /api/auth/logout
 * Logout user (invalidate token on client side)
 */
router.post('/logout', verifyToken, requireAuth, async (req, res, next) => {
  try {
    await AuditLog.log(req.user.id, 'USER_LOGOUT', 'user', req.user.id, {}, req.ip);

    res.status(200).json({
      success: true,
      statusCode: 200,
      message: 'Logout successful',
    });
  } catch (error) {
    next(error);
  }
});

/**
 * GET /api/auth/me
 * Get current user info
 */
router.get('/me', verifyToken, requireAuth, async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id);

    res.status(200).json({
      success: true,
      statusCode: 200,
      data: {
        id: user.id,
        email: user.email,
        first_name: user.first_name,
        last_name: user.last_name,
        created_at: user.created_at,
        last_login: user.last_login,
      },
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
