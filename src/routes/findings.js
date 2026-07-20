// NHI Findings routes (demo data)
const express = require('express');
const { verifyToken, requireAuth } = require('../middleware/auth');
const { NotFoundError } = require('../utils/errors');

const router = express.Router();

const demoFindings = [
  {
    id: 'finding-001',
    title: 'Unapproved service account token rotation',
    summary: 'A service account with elevated permissions is still using a long-lived token outside the approved rotation cycle.',
    severity: 'critical',
    finding_type: 'token-exposure',
    created_at: '2026-07-18T10:30:00Z',
  },
  {
    id: 'finding-002',
    title: 'Excessive Jira webhook permissions',
    summary: 'The integration app has broad webhook permissions that are not scoped to the current project.',
    severity: 'high',
    finding_type: 'permission-scope',
    created_at: '2026-07-17T16:20:00Z',
  },
  {
    id: 'finding-003',
    title: 'Stale CI/CD deployment key',
    summary: 'A deployment key used by the CI/CD pipeline has not been rotated in over 180 days and has no expiration set.',
    severity: 'high',
    finding_type: 'stale_account',
    created_at: '2026-07-16T09:15:00Z',
  },
  {
    id: 'finding-004',
    title: 'API key committed to public repository',
    summary: 'A third-party API key was found committed in a public repository commit history.',
    severity: 'critical',
    finding_type: 'token-exposure',
    created_at: '2026-07-15T14:05:00Z',
  },
  {
    id: 'finding-005',
    title: 'Overprivileged database service account',
    summary: 'A service account used for read-only reporting has been granted write and delete permissions on production tables.',
    severity: 'medium',
    finding_type: 'overprivileged_key',
    created_at: '2026-07-14T11:40:00Z',
  },
  {
    id: 'finding-006',
    title: 'Expiring TLS client certificate',
    summary: 'A machine-to-machine TLS client certificate used for internal service auth expires in 7 days with no renewal scheduled.',
    severity: 'low',
    finding_type: 'expiring_credential',
    created_at: '2026-07-13T08:50:00Z',
  },
];

/**
 * GET /api/findings
 * List NHI findings (demo data)
 * Optional query params: severity, finding_type
 */
router.get('/', verifyToken, requireAuth, (req, res) => {
  const { severity, finding_type } = req.query;

  let findings = demoFindings;
  if (severity) {
    findings = findings.filter((finding) => finding.severity === severity);
  }
  if (finding_type) {
    findings = findings.filter((finding) => finding.finding_type === finding_type);
  }

  res.status(200).json({
    success: true,
    statusCode: 200,
    data: findings,
  });
});

/**
 * GET /api/findings/:findingId
 * Get a single finding by ID (demo data)
 */
router.get('/:findingId', verifyToken, requireAuth, (req, res, next) => {
  const finding = demoFindings.find((item) => item.id === req.params.findingId);

  if (!finding) {
    return next(new NotFoundError('Finding not found'));
  }

  res.status(200).json({
    success: true,
    statusCode: 200,
    data: finding,
  });
});

module.exports = router;
