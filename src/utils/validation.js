// Input validation schemas and utilities
const Joi = require('joi');

// User registration schema
const registerSchema = Joi.object({
  email: Joi.string().email().required().messages({
    'string.email': 'Invalid email format',
    'any.required': 'Email is required',
  }),
  password: Joi.string().min(8).required().messages({
    'string.min': 'Password must be at least 8 characters',
    'any.required': 'Password is required',
  }),
  first_name: Joi.string().max(100).optional(),
  last_name: Joi.string().max(100).optional(),
});

// User login schema
const loginSchema = Joi.object({
  email: Joi.string().email().required(),
  password: Joi.string().required(),
});

// Jira integration schema
const jiraIntegrationSchema = Joi.object({
  jira_instance_url: Joi.string().uri().required().messages({
    'string.uri': 'Invalid Jira instance URL',
  }),
  jira_api_token: Joi.string().required().messages({
    'any.required': 'Jira API token is required',
  }),
  jira_email: Joi.string().email().required(),
  default_project_key: Joi.string().alphanum().max(50).optional(),
});

// NHI Ticket creation schema
const createTicketSchema = Joi.object({
  jira_integration_id: Joi.string().uuid().required(),
  jira_project_key: Joi.string().alphanum().max(50).required(),
  title: Joi.string().max(500).required().messages({
    'string.max': 'Title must not exceed 500 characters',
    'any.required': 'Title is required',
  }),
  description: Joi.string().optional(),
  finding_type: Joi.string().max(100).optional(),
  severity: Joi.string().valid('critical', 'high', 'medium', 'low').optional(),
});

// External API ticket creation schema (without user_id, uses API key auth)
const externalTicketSchema = Joi.object({
  jira_project_key: Joi.string().alphanum().max(50).required(),
  title: Joi.string().max(500).required(),
  description: Joi.string().optional(),
  finding_type: Joi.string().max(100).optional(),
  severity: Joi.string().valid('critical', 'high', 'medium', 'low').optional(),
});

// API key creation schema
const createApiKeySchema = Joi.object({
  name: Joi.string().max(255).required(),
  expires_at: Joi.date().iso().optional(),
});

/**
 * Validate input against a schema
 * @param {object} data - Data to validate
 * @param {Joi.Schema} schema - Joi schema
 * @returns {object} - { error, value }
 */
function validate(data, schema) {
  return schema.validate(data, { abortEarly: false });
}

module.exports = {
  registerSchema,
  loginSchema,
  jiraIntegrationSchema,
  createTicketSchema,
  externalTicketSchema,
  createApiKeySchema,
  validate,
};
