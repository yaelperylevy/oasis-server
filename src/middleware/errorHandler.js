// Error handling middleware
const { AppError } = require('../utils/errors');

/**
 * Central error handler middleware
 */
const errorHandler = (err, req, res, next) => {
  err.statusCode = err.statusCode || 500;
  err.message = err.message || 'Internal Server Error';

  // Log error
  if (process.env.NODE_ENV === 'development') {
    console.error({
      error: err.message,
      statusCode: err.statusCode,
      stack: err.stack,
    });
  }

  // Handle specific error types
  if (err.name === 'ValidationError' && err.errors && Object.keys(err.errors).length) {
    // Joi validation errors
    const errors = Object.keys(err.errors).map(key => ({
      field: key,
      message: err.errors[key],
    }));
    return res.status(400).json({
      success: false,
      statusCode: 400,
      message: 'Validation error',
      errors,
    });
  }

  if (err.code === '23505') {
    // Unique constraint violation
    return res.status(409).json({
      success: false,
      statusCode: 409,
      message: 'Resource already exists',
    });
  }

  if (err.code === '23503') {
    // Foreign key violation
    return res.status(400).json({
      success: false,
      statusCode: 400,
      message: 'Invalid reference to related resource',
    });
  }

  res.status(err.statusCode).json({
    success: false,
    statusCode: err.statusCode,
    message: err.message,
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack }),
  });
};

/**
 * Not found handler middleware
 */
const notFoundHandler = (req, res) => {
  res.status(404).json({
    success: false,
    statusCode: 404,
    message: 'Route not found',
    path: req.originalUrl,
  });
};

module.exports = {
  errorHandler,
  notFoundHandler,
};
