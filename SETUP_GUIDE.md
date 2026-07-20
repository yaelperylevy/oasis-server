# Setup & Getting Started Guide

## Quick Overview

This is a production-ready Node.js/Express server for the IdentityHub Jira Integration POC. It provides:

- **JWT Authentication**: User registration, login, and session management
- **Jira Integration**: Connect multiple Jira workspaces and manage authentication
- **NHI Findings**: Create and track security findings as Jira tickets
- **REST API**: Complete REST API for external systems (CI/CD, scanners)
- **PostgreSQL Database**: Secure storage with encryption for sensitive data
- **Docker**: One-command setup with Docker Compose

---

## Prerequisites
- Docker Desktop installed ([download](https://www.docker.com/products/docker-desktop))
- That's it! Docker includes Docker Compose

---

## Installation & Startup

**Step 1: Clone and configure**
```bash
cd /path/to/oasis
cp .env.example .env
```

**Step 2: Update .env with your settings** (optional for development)
```env
# For production, change these:
JWT_SECRET=your-super-secret-key-change-in-production
DB_PASSWORD=change_me_in_production
```

**Step 3: Start everything**
```bash
docker-compose up --build
```

**Step 4: Verify services are running**
```bash
# In another terminal
curl http://localhost:3000/health

# Should return:
# {"success":true,"message":"Service is healthy",...}
```

The database will automatically initialize on first run (via `scripts/init.sql`).

---

## Testing the API

### Using the Provided Test Script

```bash
# Make script executable
chmod +x API_TEST_EXAMPLES.sh

# Run all example requests
./API_TEST_EXAMPLES.sh
```

This script demonstrates:
1. User registration
2. User login
3. Getting user info
4. Creating Jira integration
5. Getting Jira projects
6. Creating NHI tickets
7. Viewing tickets

### Manual Testing with cURL

**1. Register a user**
```bash
curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "user@example.com",
    "password": "SecurePassword123",
    "first_name": "John",
    "last_name": "Doe"
  }'
```

**2. Login**
```bash
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "user@example.com",
    "password": "SecurePassword123"
  }'
```

This returns a token. Copy it for the next requests:
```bash
export TOKEN="eyJhbGciOiJIUzI1NiIs..."
```

**3. Connect Jira workspace**
```bash
curl -X POST http://localhost:3000/api/jira/integrations \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "jira_instance_url": "https://your-company.atlassian.net",
    "jira_email": "your-email@company.com",
    "jira_api_token": "ATATT3xFfGF0_YOUR_TOKEN",
    "default_project_key": "PROJ"
  }'
```

**4. Create a finding ticket**
```bash
curl -X POST http://localhost:3000/api/tickets \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "jira_integration_id": "integration-uuid-from-step-3",
    "jira_project_key": "PROJ",
    "title": "Stale Service Account: svc-deploy-prod",
    "description": "Has been inactive for 90 days",
    "finding_type": "stale_account",
    "severity": "high"
  }'
```

**5. Get recent tickets**
```bash
curl -X GET http://localhost:3000/api/tickets/recent \
  -H "Authorization: Bearer $TOKEN"
```

---

## Running Tests

### Unit Tests
```bash
# Run all tests
npm test

# Run with coverage report
npm test -- --coverage

# Watch mode (re-run on file changes)
npm run test:watch
```

### Test Structure
- **Encryption tests**: Verify encryption/decryption logic
- **Validation tests**: Check input validation schemas
- **Error tests**: Verify error classes
- **Route tests**: Test Express middleware and 404 handling

### Test Output Example
```
 PASS  tests/utils/encryption.test.js
 PASS  tests/utils/validation.test.js
 PASS  tests/utils/errors.test.js
 PASS  tests/routes/app.test.js

Test Suites: 4 passed, 4 total
Tests:       28 passed, 28 total
```

---

## Code Quality

### Linting
```bash
npm run lint
```

Checks code style, detects common errors, enforces best practices.

---

## Project Structure Explained

```
oasis/
├── src/                          # Application source code
│   ├── config/
│   │   └── database.js          # PostgreSQL connection pool
│   ├── middleware/
│   │   ├── auth.js              # JWT and API key verification
│   │   └── errorHandler.js      # Global error handling
│   ├── models/                  # Database layer
│   │   ├── User.js
│   │   ├── JiraIntegration.js
│   │   ├── NhiTicket.js
│   │   ├── ApiKey.js
│   │   └── AuditLog.js
│   ├── routes/                  # API endpoints
│   │   ├── auth.js              # /api/auth/*
│   │   ├── jira.js              # /api/jira/*
│   │   ├── tickets.js           # /api/tickets/*
│   │   |── external.js          # /api/external/*
│   │   └── findings.js          # /api/findings/*
│   ├── services/
│   │   └── JiraService.js       # Jira API interaction
│   ├── utils/
│   │   ├── encryption.js        # Crypto utilities
│   │   ├── validation.js        # Input validation schemas
│   │   └── errors.js            # Custom error classes
│   ├── app.js                   # Express app setup
│   └── index.js                 # Server entry point
├── tests/                        # Unit tests
├── scripts/
│   └── init.sql                 # Database schema
├── docker-compose.yml           # Local development stack
├── Dockerfile                   # Production container image
├── package.json                 # Dependencies and scripts
├── .env.example                 # Environment variables template
├── README.md                    # Full documentation
├── DECISIONS.md                 # Architecture decisions
└── API_TEST_EXAMPLES.sh        # Example cURL commands
```

---

## Environment Variables

### Development Defaults (already in .env.example)
```env
NODE_ENV=development
PORT=3000
DB_HOST=localhost
DB_PORT=5432
JWT_SECRET=your-secret-key-change-in-production
```

### Production (must be changed)
```env
NODE_ENV=production
JWT_SECRET=generate-a-random-32-character-key
DB_PASSWORD=use-a-strong-random-password
CORS_ORIGIN=https://your-domain.com
```

### Generate Secure Keys
```bash
# Generate a random JWT secret
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"

# Generate a random password
node -e "console.log(require('crypto').randomBytes(16).toString('hex'))"
```

---

## Common Commands

| Task | Command |
|------|---------|
| Start server | `npm start` or `npm run dev` |
| Run tests | `npm test` |
| Run linter | `npm run lint` |
| Docker start | `docker-compose up` |
| Docker stop | `docker-compose down` |
| View database | `psql -h localhost -U identityhub -d identityhub_jira` |
| Generate API key | `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"` |

---

## Database Connection

### Connect with psql (local)
```bash
psql -h localhost \
  -U identityhub \
  -d identityhub_jira \
  -c "SELECT COUNT(*) FROM users;"
```

### Connect from app (automatic)
- Configured via environment variables
- Connection pool manages connections
- Automatic retry on failure

### View tables
```sql
-- Connect to database first
SELECT * FROM users;
SELECT * FROM jira_integrations;
SELECT * FROM nhi_tickets;
SELECT * FROM api_keys;
SELECT * FROM audit_logs;
```

---

## Troubleshooting

### "Connection refused" on port 5432
```bash
# Check if PostgreSQL is running
docker ps | grep postgres

# Or check local PostgreSQL
sudo systemctl status postgresql
```

### "Cannot connect to Docker daemon"
```bash
# Start Docker Desktop or daemon
# On Linux: sudo systemctl start docker
```

### "Port 3000 already in use"
```bash
# Find what's using port 3000
lsof -i :3000

# Kill the process
kill -9 <PID>

# Or use a different port
PORT=3001 npm run dev
```

### Database initialization fails
```bash
# Manually initialize
npm run db:migrate

# Or manually with psql
psql -h localhost -U identityhub -d identityhub_jira -f scripts/init.sql
```

### Tests fail with connection refused
```bash
# Ensure PostgreSQL is running
docker ps

# Or create test database
createdb identityhub_test
```

---

## Next Steps

1. **Read the full documentation**: See [README.md](README.md)
2. **Review architecture decisions**: See [DECISIONS.md](DECISIONS.md)
3. **Understand the API**: Start with `/api/auth/register` and `/api/auth/login`
4. **Test with real Jira**: Get a [free Jira account](https://www.atlassian.com/software/jira/free)
5. **Explore database schema**: `scripts/init.sql`
6. **Write custom tests**: Add to `tests/` directory

---

## Security Notes

### Development
- Defaults are insecure (for ease of testing)
- Default JWT secret visible in .env.example
- CORS allows all origins
- No rate limiting enforced

### Production Checklist
Before deploying to production:

- [ ] Change `JWT_SECRET` to a random 32+ character string
- [ ] Change `DB_PASSWORD` to a strong password
- [ ] Set `NODE_ENV=production`
- [ ] Configure proper `CORS_ORIGIN`
- [ ] Enable HTTPS/TLS at reverse proxy
- [ ] Rotate secrets regularly
- [ ] Enable database backups
- [ ] Set up monitoring and alerting
- [ ] Review Helmet security headers
- [ ] Configure rate limiting appropriately

---

## Getting Help

### Check Logs
```bash
# Docker logs
docker-compose logs -f app

# Local logs (during npm run dev)
# Check console output
```

### API Documentation
- Full endpoint docs: [README.md](README.md)
- Test examples: [API_TEST_EXAMPLES.sh](API_TEST_EXAMPLES.sh)

### Common Issues
- Database connection: Check .env DATABASE settings
- Auth failures: Check JWT_SECRET is consistent
- Jira integration: Verify API token and email
- Port conflicts: Use different PORT in .env

---

## Support

For issues or questions:
1. Check this guide
2. Review [README.md](README.md) and [DECISIONS.md](DECISIONS.md)
3. Check logs for error messages
4. Review test files for usage examples
