// External API routes - for integration with scanners, CI/CD pipelines, etc.
const express = require('express');
const NhiTicket = require('../models/NhiTicket');
const JiraIntegration = require('../models/JiraIntegration');
const JiraService = require('../services/JiraService');
const AuditLog = require('../models/AuditLog');
const { validate, externalTicketSchema } = require('../utils/validation');
const { ValidationError } = require('../utils/errors');
const { verifyApiKey } = require('../middleware/auth');

const router = express.Router();

/**
 * POST /api/external/tickets
 * Create NHI ticket via external API using API key authentication
 * 
 * Headers:
 *   Authorization: Bearer <api-key>
 * 
 * Body:
 *   {
 *     "jira_project_key": "PROJ",
 *     "title": "Stale Service Account: svc-deploy-prod",
 *     "description": "...",
 *     "finding_type": "stale_account",
 *     "severity": "critical"
 *   }
 */
router.post('/tickets', verifyApiKey, async (req, res, next) => {
  try {
    const { error, value } = validate(req.body, externalTicketSchema);

    if (error) {
      const errors = error.details.reduce((acc, detail) => {
        acc[detail.path[0]] = detail.message;
        return acc;
      }, {});
      throw new ValidationError('Validation failed', errors);
    }

    const userId = req.user.id;

    // Get user's active Jira integration (default or first active)
    const integrations = await JiraIntegration.findByUserId(userId);
    if (integrations.length === 0) {
      throw new ValidationError('No Jira integration configured for user');
    }

    const integration = await JiraIntegration.getForApiCall(integrations[0].id, userId);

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
        labels: ['nhi-finding', 'external-api'],
      }
    );

    const ticket = await NhiTicket.create(
      userId,
      integration.id,
      value.jira_project_key,
      value.title,
      value.description,
      value.finding_type,
      value.severity,
      true, // created_via_api = true
      jiraIssue.key,
      jiraIssue.id,
      jiraIssue.url
    );

    await AuditLog.log(userId, 'EXTERNAL_TICKET_CREATED', 'nhi_ticket', ticket.id, {
      jira_project_key: value.jira_project_key,
      jira_issue_key: jiraIssue.key,
      finding_type: value.finding_type,
    }, req.ip);

    res.status(201).json({
      success: true,
      statusCode: 201,
      message: 'Ticket created successfully',
      data: {
        id: ticket.id,
        title: ticket.title,
        jira_issue_key: jiraIssue.key,
        jira_issue_id: jiraIssue.id,
        jira_url: jiraIssue.url,
        created_at: ticket.created_at,
      },
    });
  } catch (error) {
    next(error);
  }
});

/**
 * GET /api/external/status
 * Health check endpoint for external systems
 */
router.get('/status', (req, res) => {
  res.status(200).json({
    success: true,
    statusCode: 200,
    message: 'API is operational',
    timestamp: new Date().toISOString(),
  });
});

module.exports = router;
