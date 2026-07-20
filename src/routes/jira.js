// Jira Integration routes
const express = require('express');
const JiraIntegration = require('../models/JiraIntegration');
const JiraService = require('../services/JiraService');
const AuditLog = require('../models/AuditLog');
const { validate, jiraIntegrationSchema } = require('../utils/validation');
const { ValidationError } = require('../utils/errors');
const { verifyToken, requireAuth } = require('../middleware/auth');

const router = express.Router();

// Protect all routes with authentication
router.use(verifyToken, requireAuth);

/**
 * POST /api/jira/integrations
 * Create new Jira integration for authenticated user
 */
router.post('/integrations', async (req, res, next) => {
  try {
    const { error, value } = validate(req.body, jiraIntegrationSchema);

    if (error) {
      const errors = error.details.reduce((acc, detail) => {
        acc[detail.path[0]] = detail.message;
        return acc;
      }, {});
      throw new ValidationError('Validation failed', errors);
    }

    // Test connection to Jira first
    const testIntegration = {
      jira_instance_url: value.jira_instance_url,
      jira_email: value.jira_email,
      jira_api_token: value.jira_api_token,
    };

    try {
      await JiraService.testConnection(testIntegration);
    } catch (jiraError) {
      throw new ValidationError('Failed to connect to Jira: ' + jiraError.message);
    }

    const integration = await JiraIntegration.create(
      req.user.id,
      value.jira_instance_url,
      value.jira_api_token,
      value.jira_email,
      value.default_project_key
    );

    await AuditLog.log(req.user.id, 'JIRA_INTEGRATION_CREATED', 'jira_integration', integration.id, {
      jira_instance_url: value.jira_instance_url,
    }, req.ip);

    res.status(201).json({
      success: true,
      statusCode: 201,
      message: 'Jira integration created successfully',
      data: integration,
    });
  } catch (error) {
    next(error);
  }
});

/**
 * GET /api/jira/integrations
 * Get all Jira integrations for authenticated user
 */
router.get('/integrations', async (req, res, next) => {
  try {
    const integrations = await JiraIntegration.findByUserId(req.user.id);

    res.status(200).json({
      success: true,
      statusCode: 200,
      data: integrations,
    });
  } catch (error) {
    next(error);
  }
});

/**
 * GET /api/jira/integrations/:integrationId
 * Get specific Jira integration
 */
router.get('/integrations/:integrationId', async (req, res, next) => {
  try {
    const integration = await JiraIntegration.findById(req.params.integrationId, req.user.id);

    // Remove sensitive token from response
    const safeIntegration = { ...integration };
    delete safeIntegration.jira_api_token;

    res.status(200).json({
      success: true,
      statusCode: 200,
      data: safeIntegration,
    });
  } catch (error) {
    next(error);
  }
});

/**
 * DELETE /api/jira/integrations/:integrationId
 * Deactivate Jira integration
 */
router.delete('/integrations/:integrationId', async (req, res, next) => {
  try {
    await JiraIntegration.deactivate(req.params.integrationId, req.user.id);

    await AuditLog.log(req.user.id, 'JIRA_INTEGRATION_DELETED', 'jira_integration', req.params.integrationId, {}, req.ip);

    res.status(200).json({
      success: true,
      statusCode: 200,
      message: 'Jira integration removed successfully',
    });
  } catch (error) {
    next(error);
  }
});

/**
 * GET /api/jira/projects
 * Get projects from Jira instance
 * Query params: integrationId
 */
router.get('/projects', async (req, res, next) => {
  try {
    const { integrationId } = req.query;

    if (!integrationId) {
      throw new ValidationError('integrationId query parameter is required');
    }

    const integration = await JiraIntegration.getForApiCall(integrationId, req.user.id);
    const projects = await JiraService.getProjects(integration);

    res.status(200).json({
      success: true,
      statusCode: 200,
      data: projects,
    });
  } catch (error) {
    next(error);
  }
});

/**
 * POST /api/jira/test
 * Test a Jira connection. Either pass integrationId to test a saved
 * integration, or pass jira_instance_url/jira_email/jira_api_token directly
 * to test credentials before saving them.
 */
router.post('/test', async (req, res, next) => {
  try {
    const { integrationId, jira_instance_url, jira_email, jira_api_token } = req.body;

    let integration;
    if (integrationId) {
      integration = await JiraIntegration.getForApiCall(integrationId, req.user.id);
    } else if (jira_instance_url && jira_email && jira_api_token) {
      integration = { jira_instance_url, jira_email, jira_api_token };
    } else {
      throw new ValidationError(
        'Either integrationId, or jira_instance_url, jira_email, and jira_api_token, are required'
      );
    }

    const result = await JiraService.testConnection(integration);

    res.status(200).json({
      success: true,
      statusCode: 200,
      message: 'Connection successful',
      data: result,
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
