# Architectural Decisions & Reasoning

## Overview
This document explains the key architectural decisions made in the IdentityHub Jira Integration POC and the reasoning behind them.

---

## 1. Technology Stack Selection

### Node.js + Express.js
**Decision**: Use Node.js with Express.js for the backend API

**Reasoning**:
- **Speed of Development**: Rapid prototyping with minimal boilerplate
- **Ecosystem**: Rich npm ecosystem for integrations, validation, encryption
- **Scalability**: Event-driven, non-blocking I/O suitable for I/O-bound operations
- **Frictionless Deployment**: Easy containerization and multi-platform support
- **Developer Experience**: Single language (JavaScript) across backend

### PostgreSQL
**Decision**: Use PostgreSQL as the primary relational database

**Reasoning**:
- **ACID Compliance**: Strong data consistency guarantees for financial/security data
- **JSON Support**: JSONB for flexible audit logging
- **Advanced Features**: Window functions, CTEs for complex queries
- **Reliability**: Battle-tested in enterprise environments
- **Open Source**: No licensing concerns for POC

### JWT Authentication
**Decision**: Use JWT tokens for session management

**Reasoning**:
- **Stateless**: No server-side session storage needed
- **Scalable**: Easy horizontal scaling without session affinity
- **Standard**: Industry-standard approach for APIs
- **Mobile-Friendly**: Works well with mobile and SPA clients
- **Auditability**: Token payload can be decoded to track user actions

### Docker Compose
**Decision**: Use Docker Compose for local development and deployment

**Reasoning**:
- **Consistency**: "Works on my machine" problem solved
- **Simplicity**: Single command to spin up entire stack
- **No Dependencies**: Only requires Docker installation
- **Production-Ready**: Same containers can move to production
- **Easy Onboarding**: New developers can start working immediately

---

## 2. Security & Multi-Tenancy

### Encryption at Rest
**Decision**: Encrypt sensitive data (Jira API tokens) at rest

**Reasoning**:
- **Compliance**: Meets security best practices and compliance requirements
- **Breach Mitigation**: Leaked database doesn't expose credentials
- **User Trust**: Shows professional security posture
- **Token Safety**: API tokens never readable by SQL queries

**Implementation**: AES-256-CBC with random IV per encryption

### Password Hashing
**Decision**: Use bcryptjs for password hashing

**Reasoning**:
- **Timing-Safe**: Resistant to timing attacks
- **Slow by Design**: Built-in protection against brute force
- **Industry Standard**: Recommended by OWASP
- **No Salt Management**: Salt handled automatically

**Configuration**: 10 salt rounds (10-12 is recommended)

### API Key Management
**Decision**: Hash API keys with SHA256, never store plaintext

**Reasoning**:
- **Non-Reversible**: One-way hash prevents key reconstruction
- **Lookup Efficiency**: Can verify key by hashing incoming key
- **Compliance**: Meets PCI-DSS requirements if handling payments
- **Single-Display**: Key only shown once when created (like GitHub)

### User Isolation
**Decision**: All queries include user_id filter

**Reasoning**:
- **Defense in Depth**: Authorization at query level
- **Prevents Logic Errors**: Even SQL bugs can't leak user data
- **Audit Trail**: Can track who accessed what
- **Row-Level Security**: PostgreSQL RLS could be added later

---

## 3. Error Handling & Validation

### Custom Error Classes
**Decision**: Implement custom error classes with HTTP status codes

**Reasoning**:
- **Consistency**: Standardized error responses across API
- **Proper HTTP Status**: Correct status code for each error type
- **User-Friendly Messages**: Clear errors don't expose implementation details
- **Logging**: Operational vs. security errors handled differently
- **Type Safety**: Can catch and handle specific error types

### Input Validation with Joi
**Decision**: Use Joi for schema validation

**Reasoning**:
- **Declarative**: Schema clearly documents API contract
- **Reusable**: Same schema for validation, documentation
- **Comprehensive**: Handles all common validation cases
- **Error Details**: Detailed validation error messages
- **Type Coercion**: Automatic type conversion where appropriate

### Early Validation
**Decision**: Validate inputs at route level before business logic

**Reasoning**:
- **Fail Fast**: Catch errors early
- **Performance**: Don't waste resources on invalid requests
- **Security**: Prevent injection attacks
- **User Experience**: Provide feedback immediately

---

## 4. Database Design

### UUID Primary Keys
**Decision**: Use UUID instead of auto-incrementing integers

**Reasoning**:
- **Privacy**: IDs don't leak information about data volume
- **Distributed**: Can generate IDs without database coordination
- **Merging**: Can merge databases without ID conflicts
- **Non-Sequential**: Prevents enumeration attacks

### Soft Deletes
**Decision**: Use is_active flag instead of hard deletes

**Reasoning**:
- **Audit Trail**: Keep deleted data for compliance
- **Undelete**: Can recover accidentally deleted items
- **Referential Integrity**: No orphaned foreign keys
- **Analytics**: Historical data available for analysis

**Trade-off**: Requires adding `is_active = true` to every WHERE clause

### Audit Logging
**Decision**: Log all significant actions to audit_logs table

**Reasoning**:
- **Compliance**: Meet regulatory requirements
- **Forensics**: Track what happened and when
- **Security**: Detect suspicious patterns
- **Accountability**: Know who did what
- **JSONB Details**: Flexible schema for different action types

### Indexes Strategy
**Decision**: Add indexes on frequently queried columns

**Reasoning**:
- **Performance**: Faster queries for common operations
- **User Email**: Frequent lookups during login
- **User ID Foreign Keys**: Join operations
- **Timestamps**: Range queries for recent items
- **Trade-off**: Slower writes, faster reads (acceptable for this workload)

---

## 5. API Design

### RESTful Conventions
**Decision**: Follow REST conventions for endpoint design

**Reasoning**:
- **Predictability**: Developers expect `/api/resource` patterns
- **Standard Methods**: GET (read), POST (create), DELETE (remove)
- **Status Codes**: Meaningful HTTP status codes
- **Documentation**: Self-documenting API structure

### Separation of Auth & API Key
**Decision**: Two different authentication mechanisms

**Reasoning**:
- **User Sessions**: JWT for interactive users
- **External Systems**: API keys for CI/CD, scanners
- **Scope Isolation**: Each has different permissions/audit trails
- **Revocation**: Can revoke API keys without affecting user sessions
- **Rotation**: API keys can be rotated independently

### Filtering & Pagination
**Decision**: Support query parameters for filtering and pagination

**Reasoning**:
- **Flexibility**: Clients can request specific data
- **Performance**: Avoid transferring unnecessary data
- **Scalability**: Handle large datasets efficiently
- **Limits**: Cap results to prevent abuse

---

## 6. External Service Integration (Jira)

### Service Abstraction
**Decision**: Create JiraService class to abstract Jira API calls

**Reasoning**:
- **Testability**: Can mock Jira service in tests
- **Error Handling**: Centralized Jira error handling
- **Retry Logic**: Could add exponential backoff here
- **Rate Limiting**: Could implement token bucket algorithm
- **Version Management**: Single point to handle API version changes

### Credential Encryption
**Decision**: Decrypt credentials only when needed for API calls

**Reasoning**:
- **Memory Safety**: Credentials not held in memory longer than needed
- **Attack Surface**: Minimize time credentials are exposed
- **Audit**: Can log when credentials are used
- **Rotation**: Can re-encrypt with new key if needed

### Graceful Degradation
**Decision**: Store ticket record even if Jira creation fails

**Reasoning**:
- **Resilience**: Not dependent on Jira availability
- **Retry Capable**: Could implement background retry job
- **Audit**: Know which tickets failed to sync
- **User Experience**: User sees something happened
- **Trade-off**: Introduces data consistency complexity

---

## 7. Testing Strategy

### Unit Tests
**Decision**: Focus unit tests on utilities and error classes

**Reasoning**:
- **Speed**: Fast to run, good feedback loop
- **Isolation**: Test logic in isolation
- **Deterministic**: No external dependencies
- **Coverage**: Easy to achieve high coverage

### Route Integration Tests
**Decision**: Test routes with supertest using in-memory app

**Reasoning**:
- **Full Stack**: Test request/response flow
- **Middleware**: Verify auth, error handling middleware
- **No Database**: Faster tests, but limited coverage

### Missing: Database Tests
**Note**: Would require test database setup. In production, include:
- Model tests with actual database
- Transaction tests
- Concurrent access tests
- Migration tests

---

## 8. Configuration Management

### Environment Variables
**Decision**: Use .env files for configuration

**Reasoning**:
- **12-Factor App**: Industry standard approach
- **Security**: Secrets not in version control
- **Flexibility**: Different config per environment
- **Simplicity**: No complex configuration language

### Multiple .env Files
**Decision**: Separate .env, .env.example, .env.test

**Reasoning**:
- **Security**: .env never committed
- **Documentation**: .env.example shows required vars
- **Testing**: Isolated test configuration
- **Defaults**: sensible defaults in .env.example

---

## 9. Performance Optimizations

### Connection Pooling
**Decision**: Use pg library with connection pool

**Reasoning**:
- **Reuse**: Avoid creating new connections per request
- **Overhead Reduction**: Connection creation is expensive
- **Load Distribution**: Connections shared across requests
- **Configuration**: Pool size tuned based on load

### Single Query Per Operation
**Decision**: Use efficient queries instead of N+1

**Reasoning**:
- **Database Load**: Fewer round trips
- **Network Latency**: Reduced latency impact
- **Connection Usage**: Hold connections less time

### Async/Await Pattern
**Decision**: Use async/await for sequential operations

**Reasoning**:
- **Readability**: Easier to understand flow than callbacks
- **Error Handling**: Try/catch works as expected
- **Performance**: Non-blocking execution

---

## 10. Operational Considerations

### Health Checks
**Decision**: Implement /health endpoint with Docker HEALTHCHECK

**Reasoning**:
- **Container Orchestration**: Kubernetes/Docker Compose can restart unhealthy services
- **Load Balancer Integration**: Can remove unhealthy instances
- **Monitoring**: Easy to monitor service health
- **Graceful Shutdown**: Can detect readiness

### Graceful Shutdown
**Decision**: Handle SIGTERM and SIGINT signals

**Reasoning**:
- **Data Integrity**: Complete in-flight requests
- **Connection Cleanup**: Properly close database connections
- **Container Orchestration**: Works with Kubernetes termination
- **Zero Downtime**: Can deploy without dropping requests

### Structured Logging
**Decision**: Log errors with context for debugging

**Reasoning**:
- **Debugging**: Full stack traces in development
- **Monitoring**: Key information for production errors
- **Security**: No sensitive data in logs
- **Parsing**: Structured format for log aggregation

---

## 11. Future Enhancements

### Redis Caching
- Cache Jira project lists to reduce API calls
- Token blacklisting for immediate logout
- Rate limit tracking

### Background Jobs
- Async ticket creation with retry logic
- Batch operations for bulk imports
- Scheduled credential refresh

### Advanced Features
- Webhook support for Jira events
- Custom field mapping per integration
- Bulk ticket export

### Scaling
- Database read replicas
- API rate limiting per user
- Message queue for long-running operations

---

## Summary

This architecture prioritizes:
1. **Security**: Encryption, validation, multi-tenancy
2. **Reliability**: Error handling, logging, health checks
3. **Scalability**: Stateless design, connection pooling
4. **Developer Experience**: Clean code, easy testing, good documentation
5. **Maintainability**: Clear separation of concerns, industry standards

Each decision balances simplicity for a POC with production-ready patterns.
