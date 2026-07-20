// NHI Tickets/Findings routes
const express = require('express');
const NhiTicket = require('../models/NhiTicket');
const JiraIntegration = require('../models/JiraIntegration');
const JiraService = require('../services/JiraService');
const AuditLog = require('../models/AuditLog');
const { validate, createTicketSchema } = require('../utils/validation');
const { ValidationError } = require('../utils/errors');
const { verifyToken, requireAuth } = require('../middleware/auth');

const router = express.Router();

// Protect all routes with authentication
router.use(verifyToken, requireAuth);

/**
 * POST /api/tickets
 * Create a new NHI finding ticket
 */
router.post('/', async (req, res, next) => {
  try {
    const { error, value } = validate(req.body, createTicketSchema);

    if (error) {
      const errors = error.details.reduce((acc, detail) => {
        acc[detail.path[0]] = detail.message;
        return acc;
      }, {});
      throw new ValidationError('Validation failed', errors);
    }

    // Verify user has access to this integration
    const integration = await JiraIntegration.getForApiCall(value.jira_integration_id, req.user.id);

    // Create the issue in Jira first, so a failed call never leaves behind
    // a local ticket with no corresponding Jira issue
    const jiraIssue = await JiraService.createIssue(
      integration,
      value.jira_project_key,
      value.title,
      value.description,
      {
        issueType: 'Task',
        severity: value.severity,
        findingType: value.finding_type,
        labels: ['nhi-finding'],
      }
    );

    const ticket = await NhiTicket.create(
      req.user.id,
      value.jira_integration_id,
      value.jira_project_key,
      value.title,
      value.description,
      value.finding_type,
      value.severity,
      false, // not created via external API
      jiraIssue.key,
      jiraIssue.id,
      jiraIssue.url
    );

    await AuditLog.log(req.user.id, 'TICKET_CREATED', 'nhi_ticket', ticket.id, {
      jira_project_key: value.jira_project_key,
      jira_issue_key: jiraIssue.key,
    }, req.ip);

    res.status(201).json({
      success: true,
      statusCode: 201,
      message: 'NHI ticket created successfully',
      data: {
        id: ticket.id,
        title: ticket.title,
        jira_issue_key: jiraIssue.key,
        jira_url: jiraIssue.url,
        created_at: ticket.created_at,
      },
    });
  } catch (error) {
    next(error);
  }
});

/**
 * GET /api/tickets/recent
 * Get 10 most recent tickets for authenticated user
 * Optional query params: integrationId, projectKey
 */
router.get('/recent', async (req, res, next) => {
  try {
    const { integrationId, projectKey } = req.query;
    const limit = parseInt(req.query.limit || 10, 10);

    // Verify user has access to integration if specified
    if (integrationId) {
      await JiraIntegration.findById(integrationId, req.user.id);
    }

    const tickets = await NhiTicket.getRecent(
      req.user.id,
      integrationId,
      projectKey,
      Math.min(limit, 100) // Cap at 100
    );

    res.status(200).json({
      success: true,
      statusCode: 200,
      data: tickets,
    });
  } catch (error) {
    next(error);
  }
});

/**
 * GET /api/tickets/:ticketId
 * Get specific ticket details
 */
router.get('/:ticketId', async (req, res, next) => {
  try {
    const ticket = await NhiTicket.findById(req.params.ticketId, req.user.id);

    res.status(200).json({
      success: true,
      statusCode: 200,
      data: ticket,
    });
  } catch (error) {
    next(error);
  }
});

/**
 * GET /api/tickets/integration/:integrationId
 * Get tickets for a specific Jira integration
 */
router.get('/integration/:integrationId', async (req, res, next) => {
  try {
    // Verify user has access to integration
    await JiraIntegration.findById(req.params.integrationId, req.user.id);

    const limit = parseInt(req.query.limit || 10, 10);
    const tickets = await NhiTicket.getByIntegration(
      req.user.id,
      req.params.integrationId,
      Math.min(limit, 100)
    );

    res.status(200).json({
      success: true,
      statusCode: 200,
      data: tickets,
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
