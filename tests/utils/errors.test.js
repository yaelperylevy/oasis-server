// Tests for error utilities
const {
  AppError,
  ValidationError,
  AuthenticationError,
  AuthorizationError,
  NotFoundError,
  ConflictError,
  JiraServiceError,
} = require('../../src/utils/errors');

describe('Error Classes', () => {
  describe('AppError', () => {
    it('should create error with default status code', () => {
      const error = new AppError('Test error');
      expect(error.message).toBe('Test error');
      expect(error.statusCode).toBe(500);
      expect(error.isOperational).toBe(true);
    });

    it('should create error with custom status code', () => {
      const error = new AppError('Test error', 400);
      expect(error.statusCode).toBe(400);
    });
  });

  describe('ValidationError', () => {
    it('should have 400 status code', () => {
      const error = new ValidationError('Validation failed');
      expect(error.statusCode).toBe(400);
    });

    it('should store validation errors', () => {
      const errors = { email: 'Invalid email', password: 'Too short' };
      const error = new ValidationError('Validation failed', errors);
      expect(error.errors).toEqual(errors);
    });
  });

  describe('AuthenticationError', () => {
    it('should have 401 status code', () => {
      const error = new AuthenticationError('Invalid token');
      expect(error.statusCode).toBe(401);
    });

    it('should have default message', () => {
      const error = new AuthenticationError();
      expect(error.message).toBe('Authentication failed');
    });
  });

  describe('AuthorizationError', () => {
    it('should have 403 status code', () => {
      const error = new AuthorizationError('Access denied');
      expect(error.statusCode).toBe(403);
    });

    it('should have default message', () => {
      const error = new AuthorizationError();
      expect(error.message).toBe('Unauthorized access');
    });
  });

  describe('NotFoundError', () => {
    it('should have 404 status code', () => {
      const error = new NotFoundError('User not found');
      expect(error.statusCode).toBe(404);
    });
  });

  describe('ConflictError', () => {
    it('should have 409 status code', () => {
      const error = new ConflictError('Email already exists');
      expect(error.statusCode).toBe(409);
    });
  });

  describe('JiraServiceError', () => {
    it('should have custom status code', () => {
      const error = new JiraServiceError('Connection failed', 503);
      expect(error.statusCode).toBe(503);
    });

    it('should have default status code', () => {
      const error = new JiraServiceError('Service error');
      expect(error.statusCode).toBe(500);
    });
  });
});
