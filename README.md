# IdentityHub Jira Integration - POC Server

A production-ready proof-of-concept integration platform that allows organizations to report NHI (Non-Human Identity) findings directly to their Jira workspace.

## Architecture Overview

### Tech Stack
- **Runtime**: Node.js 18+
- **Framework**: Express.js
- **Database**: PostgreSQL 16
- **Authentication**: JWT + API Keys
- **Containerization**: Docker + Docker Compose
- **Testing**: Jest
- **Security**: Helmet, CORS, Rate Limiting, bcrypt

### Project Structure

```
├── src/
│   ├── config/              # Configuration files
│   ├── middleware/          # Express middleware (auth, error handling)
│   ├── models/              # Database models
│   ├── routes/              # API route handlers
│   ├── services/            # Business logic (Jira service)
│   ├── utils/               # Utilities (encryption, validation, errors)
│   ├── app.js               # Express app setup
│   └── index.js             # Server entry point
├── tests/                   # Unit tests
├── scripts/                 # Database initialization
├── docker-compose.yml       # Docker Compose configuration
├── Dockerfile               # Container image definition
└── package.json             # Dependencies and scripts
```

## Security & Architecture Decisions

### Multi-Tenancy
- **User Isolation**: Each user can only access their own integrations and tickets
- **Database Constraints**: Foreign keys and row-level authorization checks prevent data leakage
- **Session Management**: JWT tokens are user-scoped with expiration

### Credential Management
- **Token Encryption**: Jira API tokens stored encrypted in database
- **API Key Hashing**: External API keys are hashed with SHA256
- **No Token Logging**: Sensitive data never logged

### Authentication Strategy
1. **User Login**: Email + Password → JWT token
2. **Jira Integration**: Secure token storage with encryption
3. **External API**: API key + Bearer token authentication
4. **Session Timeout**: Configurable JWT expiry (default: 24h)

### Error Handling
- **Structured Errors**: Custom error classes with appropriate HTTP status codes
- **User-Friendly Messages**: Clear error messages for frontend
- **Sensitive Data Protection**: No internal details exposed in error responses

## Quick Start

### Prerequisites
- Docker & Docker Compose
- Node.js 18+ (for local development)

### Option 1: Docker Compose (Recommended)

```bash
# Clone repository
cd /path/to/oasis

# Create .env file from template
cp .env.example .env

# Edit .env with your configuration
# Important: Change JWT_SECRET and DB_PASSWORD for production

# Start services
docker-compose up --build

# Services will be available at:
# API: http://localhost:3000
# PostgreSQL: localhost:5432
```

### Option 2: Local Development

```bash
# Install dependencies
npm install

# Create .env file
cp .env.example .env

# Start PostgreSQL (Docker only)
docker run --name identityhub-postgres \
  -e POSTGRES_USER=identityhub \
  -e POSTGRES_PASSWORD=secure_password_change_me \
  -e POSTGRES_DB=identityhub_jira \
  -p 5432:5432 \
  postgres:16-alpine

# Initialize database (scripts/migrate.js does not exist yet;
# load the schema directly instead)
psql -h localhost -U identityhub -d identityhub_jira -f scripts/init.sql

# Start server
npm run dev
```

## API Documentation

### Authentication Endpoints

#### Register User
```bash
POST /api/auth/register
Content-Type: application/json

{
  "email": "user@example.com",
  "password": "secure_password_123",
  "first_name": "John",
  "last_name": "Doe"
}

# Response: 201 Created
{
  "success": true,
  "data": {
    "id": "uuid",
    "email": "user@example.com",
    "first_name": "John",
    "last_name": "Doe"
  }
}
```

#### Login
```bash
POST /api/auth/login
Content-Type: application/json

{
  "email": "user@example.com",
  "password": "secure_password_123"
}

# Response: 200 OK
{
  "success": true,
  "data": {
    "id": "uuid",
    "email": "user@example.com",
    "token": "eyJhbGciOiJIUzI1NiIs..."
  }
}
```

#### Logout
```bash
POST /api/auth/logout
Authorization: Bearer <token>

# Response: 200 OK
{
  "success": true,
  "message": "Logout successful"
}
```

### Jira Integration Endpoints

#### Connect Jira Workspace
```bash
POST /api/jira/integrations
Authorization: Bearer <token>
Content-Type: application/json

{
  "jira_instance_url": "https://company.atlassian.net",
  "jira_email": "admin@company.com",
  "jira_api_token": "ATATT3xFfGF0_DK-l8O1234567890",
  "default_project_key": "PROJ"
}

# Response: 201 Created
{
  "success": true,
  "data": {
    "id": "integration-uuid",
    "jira_instance_url": "https://company.atlassian.net",
    "jira_email": "admin@company.com",
    "created_at": "2024-01-15T10:00:00Z"
  }
}
```

#### List Integrations
```bash
GET /api/jira/integrations
Authorization: Bearer <token>

# Response: 200 OK
{
  "success": true,
  "data": [
    {
      "id": "integration-uuid",
      "jira_instance_url": "https://company.atlassian.net",
      "default_project_key": "PROJ",
      "created_at": "2024-01-15T10:00:00Z"
    }
  ]
}
```

#### Get Projects
```bash
GET /api/jira/projects?integrationId=<integration-uuid>
Authorization: Bearer <token>

# Response: 200 OK
{
  "success": true,
  "data": [
    {
      "id": "10000",
      "key": "PROJ",
      "name": "My Project"
    }
  ]
}
```

#### Test Connection
Accepts either a saved integration, or raw credentials to test before saving anything.

```bash
POST /api/jira/test
Authorization: Bearer <token>
Content-Type: application/json

# Option A: test a saved integration
{
  "integrationId": "integration-uuid"
}

# Option B: test raw credentials (nothing is persisted)
{
  "jira_instance_url": "https://company.atlassian.net",
  "jira_email": "admin@company.com",
  "jira_api_token": "ATATT3xFfGF0_DK-l8O1234567890"
}

# Response: 200 OK
{
  "success": true,
  "data": {
    "success": true,
    "user": "admin@company.com"
  }
}
```

### NHI Tickets Endpoints

#### Create Finding Ticket
```bash
POST /api/tickets
Authorization: Bearer <token>
Content-Type: application/json

{
  "jira_integration_id": "integration-uuid",
  "jira_project_key": "PROJ",
  "title": "Stale Service Account: svc-deploy-prod",
  "description": "This service account has not been used in 90 days",
  "finding_type": "stale_account",
  "severity": "high"
}

# Response: 201 Created
{
  "success": true,
  "data": {
    "id": "ticket-uuid",
    "title": "Stale Service Account: svc-deploy-prod",
    "jira_issue_key": "PROJ-123",
    "jira_url": "https://company.atlassian.net/browse/PROJ-123",
    "created_at": "2024-01-15T10:00:00Z"
  }
}
```

#### Get Recent Tickets
```bash
GET /api/tickets/recent?integrationId=<id>&limit=10
Authorization: Bearer <token>

# Response: 200 OK
{
  "success": true,
  "data": [
    {
      "id": "ticket-uuid",
      "title": "Stale Service Account: svc-deploy-prod",
      "jira_issue_key": "PROJ-123",
      "jira_project_key": "PROJ",
      "created_at": "2024-01-15T10:00:00Z",
      "severity": "high",
      "finding_type": "stale_account"
    }
  ]
}
```

### Findings Endpoints (demo data)

#### List Findings
```bash
GET /api/findings?severity=critical&finding_type=token-exposure
Authorization: Bearer <token>

# Response: 200 OK
{
  "success": true,
  "data": [
    {
      "id": "finding-001",
      "title": "Unapproved service account token rotation",
      "summary": "A service account with elevated permissions is still using a long-lived token outside the approved rotation cycle.",
      "severity": "critical",
      "finding_type": "token-exposure",
      "created_at": "2026-07-18T10:30:00Z"
    }
  ]
}
```
Both query params are optional filters. Data is a static in-memory demo set (`src/routes/findings.js`), not read from the database.

#### Get Finding
```bash
GET /api/findings/:findingId
Authorization: Bearer <token>

# Response: 200 OK
{
  "success": true,
  "data": {
    "id": "finding-001",
    "title": "Unapproved service account token rotation",
    "severity": "critical",
    "finding_type": "token-exposure",
    "created_at": "2026-07-18T10:30:00Z"
  }
}
```

### External API Endpoints

#### Create Ticket (External Systems)
```bash
POST /api/external/tickets
Authorization: Bearer <api-key>
Content-Type: application/json

{
  "jira_project_key": "PROJ",
  "title": "Overprivileged API Key: prod-deployer",
  "description": "Service account has more permissions than required",
  "finding_type": "overprivileged_key",
  "severity": "critical"
}

# Response: 201 Created
{
  "success": true,
  "data": {
    "id": "ticket-uuid",
    "title": "Overprivileged API Key: prod-deployer",
    "jira_issue_key": "PROJ-124",
    "jira_url": "https://company.atlassian.net/browse/PROJ-124"
  }
}
```

#### API Health Status
```bash
GET /api/external/status

# Response: 200 OK
{
  "success": true,
  "message": "API is operational",
  "timestamp": "2024-01-15T10:00:00Z"
}
```

## Testing

### Run All Tests
```bash
npm test
```

### Run Tests with Coverage
```bash
npm test -- --coverage
```

### Watch Mode
```bash
npm run test:watch
```

### Test Structure
- **Unit Tests**: Encryption, validation, error classes
- **Integration Tests**: App setup, route handlers
- **Database Tests**: Model operations (requires test DB)

## Database Schema

### Users Table
- `id` (UUID): Primary key
- `email` (VARCHAR): Unique user email
- `password_hash` (VARCHAR): Bcrypt hashed password
- `first_name`, `last_name` (VARCHAR): User names
- `created_at`, `updated_at`, `last_login` (TIMESTAMP)
- `is_active` (BOOLEAN): Soft delete flag

### Jira Integrations Table
- `id` (UUID): Primary key
- `user_id` (UUID): Foreign key to users
- `jira_instance_url` (VARCHAR): Jira URL
- `jira_api_token` (TEXT): Encrypted API token (encrypted form regularly exceeds 255 chars, so this is TEXT, not VARCHAR)
- `jira_email` (VARCHAR): Jira email
- `default_project_key` (VARCHAR): Default project
- `is_active` (BOOLEAN): Deactivation flag

### NHI Tickets Table
- `id` (UUID): Primary key
- `user_id` (UUID): Foreign key to users
- `jira_integration_id` (UUID): Foreign key to integrations
- `jira_issue_key` (VARCHAR): Jira ticket key (e.g., PROJ-123)
- `jira_issue_id` (VARCHAR): Jira issue ID
- `jira_project_key` (VARCHAR): Project key
- `title`, `description` (VARCHAR/TEXT): Ticket details
- `finding_type` (VARCHAR): Type of finding
- `severity` (VARCHAR): Severity level
- `created_via_api` (BOOLEAN): Source flag
- `created_at` (TIMESTAMP)

### API Keys Table
- `id` (UUID): Primary key
- `user_id` (UUID): Foreign key to users
- `key_hash` (VARCHAR): SHA256 hashed API key
- `name` (VARCHAR): User-friendly key name
- `last_used` (TIMESTAMP): Last usage time
- `created_at` (TIMESTAMP)
- `is_active` (BOOLEAN): Deactivation flag
- `expires_at` (TIMESTAMP): Optional expiration

### Audit Logs Table
- `id` (UUID): Primary key
- `user_id` (UUID): Foreign key to users
- `action` (VARCHAR): Action performed
- `resource_type` (VARCHAR): Type of resource
- `resource_id` (VARCHAR): Resource identifier
- `details` (JSONB): Additional details
- `ip_address` (VARCHAR): Client IP
- `created_at` (TIMESTAMP)

## Configuration

### Environment Variables

```env
# Server
NODE_ENV=development|production|test
PORT=3000

# Database
DB_HOST=localhost
DB_PORT=5432
DB_USER=identityhub
DB_PASSWORD=change_me_in_production
DB_NAME=identityhub_jira

# JWT
JWT_SECRET=your-secret-key-change-in-production
JWT_EXPIRY=24h

# Security
ENCRYPTION_KEY=your-encryption-key-change-in-production
SESSION_TIMEOUT=86400000

# CORS
CORS_ORIGIN=http://localhost:3000

# Rate Limiting
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100

# API
MAX_RECENT_TICKETS=10
```

## Deployment

### Production Checklist
- [ ] Change all secret keys in `.env`
- [ ] Set `NODE_ENV=production`
- [ ] Use strong database password
- [ ] Enable HTTPS/TLS in reverse proxy
- [ ] Configure proper CORS_ORIGIN
- [ ] Set up monitoring and logging
- [ ] Configure backups for PostgreSQL
- [ ] Review and tighten rate limits
- [ ] Run security audit: `npm audit`
- [ ] Test all critical paths
- [ ] Set up health checks and alerts

### Docker Production Build
```bash
# No docker-compose.prod.yml exists yet — override via env vars/.env instead
NODE_ENV=production docker-compose up -d --build
```

## Monitoring & Logging

### Health Check
```bash
curl http://localhost:3000/health
```

### Database Connection Status
Automatically logged on startup and connection errors are printed to stdout.

### Error Logging
- Development: Full stack traces in response
- Production: Minimal error details, full logs to console

## Performance Considerations

### Database Optimization
- Indexed columns for common queries
- Prepared statements via pg library
- Connection pooling (20 concurrent connections)

### Caching Opportunities (Future)
- Redis for token blacklisting
- Response caching for project lists
- Session caching

### Scalability
- Horizontal scaling: Stateless application
- Load balancing: No session affinity required
- Database: Use read replicas for reporting

## Troubleshooting

### Database Connection Issues
```bash
# Check PostgreSQL is running
docker ps | grep postgres

# Verify credentials in .env
echo $DB_USER, $DB_PASSWORD, $DB_HOST

# Test connection
psql -h localhost -U identityhub -d identityhub_jira
```

### JWT Token Issues
- Verify `JWT_SECRET` is set and consistent
- Check token expiry with `JWT_EXPIRY`
- Ensure Authorization header format: `Bearer <token>`

### Jira Connection Errors
- Verify Jira instance URL format
- Check API token validity
- Ensure user has project permissions
- Verify project key is correct

## Thoughts

### Local ticket storage is not synced with Jira

`nhi_tickets` is a one-way write: the app creates the row (and later patches in `jira_issue_key`/`jira_issue_id`) but nothing ever flows back from Jira. Two reasons this table exists at all rather than the app just querying Jira live:

- `severity` and `finding_type` aren't real Jira fields on this instance — no `customfield_*` IDs are configured for them, so they're encoded as issue labels (`severity-critical`, `finding-type-token-exposure`) instead. Filtering/reporting on them has to happen against Postgres, not the Jira API.
- It's the durable audit trail of findings independent of Jira's availability — `GET /api/tickets/*` reads from the DB, so the app still works if Jira is down or an issue gets moved/deleted.

The cost of that independence is drift: if a ticket is closed or deleted directly in Jira, `nhi_tickets` has no way to know — there's no `status` column to drift on yet, but a `jira_url` can silently start pointing at a deleted issue. There's also a narrower bug: the DB row is created *before* the Jira API call in `tickets.js`, so a failed Jira call leaves an orphaned local ticket with no `jira_issue_key`.

**Possible fix — Jira webhooks.** Jira Cloud can push `jira:issue_deleted` and `jira:issue_updated` events (status transitions arrive as `issue_updated` with a changelog entry on the `status` field; there's no distinct "closed" event). Two practical constraints before this is buildable:

1. Jira needs a public HTTPS URL to call — `localhost` doesn't work; local dev would need a tunnel (ngrok or similar).
2. Self-registering webhooks (`POST /rest/api/3/webhook`) requires OAuth 2.0 app auth, which this integration doesn't have — it only has a per-user API token. Realistically, a site admin would need to manually add a System webhook in Jira's admin console pointing at a new `POST /api/webhooks/jira` endpoint here.

## Contributing

### Code Style
- Use ESLint for consistency
- Follow error handling patterns
- Add tests for new features
- Update documentation

### Adding Endpoints
1. Create route file in `src/routes/`
2. Implement handlers with proper validation
3. Add unit tests in `tests/routes/`
4. Update API documentation in README

## License

MIT

## Support

For issues or questions, please contact the development team.
