#!/bin/bash
# Example cURL commands for testing IdentityHub Jira Integration API

# Set base URL and variables
BASE_URL="http://localhost:3000"
REGISTER_EMAIL="testuser@example.com"
REGISTER_PASSWORD="SecurePassword123"
LOGIN_EMAIL="testuser@example.com"
LOGIN_PASSWORD="SecurePassword123"

# Colors for output
GREEN='\033[0;32m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

echo -e "${BLUE}=== IdentityHub Jira Integration API - Test Suite ===${NC}\n"

# 1. Register a new user
echo -e "${GREEN}1. Register User${NC}"
REGISTER_RESPONSE=$(curl -s -X POST "$BASE_URL/api/auth/register" \
  -H "Content-Type: application/json" \
  -d "{
    \"email\": \"$REGISTER_EMAIL\",
    \"password\": \"$REGISTER_PASSWORD\",
    \"first_name\": \"Test\",
    \"last_name\": \"User\"
  }")
echo "$REGISTER_RESPONSE" | jq '.'
echo ""

# 2. Login user
echo -e "${GREEN}2. Login User${NC}"
LOGIN_RESPONSE=$(curl -s -X POST "$BASE_URL/api/auth/login" \
  -H "Content-Type: application/json" \
  -d "{
    \"email\": \"$LOGIN_EMAIL\",
    \"password\": \"$LOGIN_PASSWORD\"
  }")
echo "$LOGIN_RESPONSE" | jq '.'

# Extract token for subsequent requests
TOKEN=$(echo "$LOGIN_RESPONSE" | jq -r '.data.token')
USER_ID=$(echo "$LOGIN_RESPONSE" | jq -r '.data.id')
echo -e "\nExtracted Token: ${BLUE}${TOKEN:0:20}...${NC}"
echo -e "User ID: ${BLUE}$USER_ID${NC}\n"

# 3. Get current user info
echo -e "${GREEN}3. Get Current User Info${NC}"
curl -s -X GET "$BASE_URL/api/auth/me" \
  -H "Authorization: Bearer $TOKEN" | jq '.'
echo ""

# 4. Get Jira integrations (should be empty)
echo -e "${GREEN}4. Get Jira Integrations (Initial - Should be empty)${NC}"
curl -s -X GET "$BASE_URL/api/jira/integrations" \
  -H "Authorization: Bearer $TOKEN" | jq '.'
echo ""

# 5. Create Jira integration
echo -e "${GREEN}5. Create Jira Integration${NC}"
JIRA_RESPONSE=$(curl -s -X POST "$BASE_URL/api/jira/integrations" \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d "{
    \"jira_instance_url\": \"https://your-company.atlassian.net\",
    \"jira_email\": \"your-email@company.com\",
    \"jira_api_token\": \"ATATT3xFfGF0_EXAMPLE_TOKEN\",
    \"default_project_key\": \"PROJ\"
  }")
echo "$JIRA_RESPONSE" | jq '.'

# Extract integration ID if successful
INTEGRATION_ID=$(echo "$JIRA_RESPONSE" | jq -r '.data.id // empty')
echo -e "Integration ID: ${BLUE}$INTEGRATION_ID${NC}\n"

# 6. Get Jira integrations (should have one)
echo -e "${GREEN}6. Get Jira Integrations (After creation)${NC}"
curl -s -X GET "$BASE_URL/api/jira/integrations" \
  -H "Authorization: Bearer $TOKEN" | jq '.'
echo ""

# 7. Test Jira connection (optional - requires valid credentials)
if [ ! -z "$INTEGRATION_ID" ] && [ "$INTEGRATION_ID" != "null" ]; then
  echo -e "${GREEN}7. Test Jira Connection${NC}"
  curl -s -X POST "$BASE_URL/api/jira/test" \
    -H "Authorization: Bearer $TOKEN" \
    -H "Content-Type: application/json" \
    -d "{\"integrationId\": \"$INTEGRATION_ID\"}" | jq '.'
  echo ""
fi

# 8. Get Jira Projects (optional - requires valid credentials)
if [ ! -z "$INTEGRATION_ID" ] && [ "$INTEGRATION_ID" != "null" ]; then
  echo -e "${GREEN}8. Get Jira Projects${NC}"
  curl -s -X GET "$BASE_URL/api/jira/projects?integrationId=$INTEGRATION_ID" \
    -H "Authorization: Bearer $TOKEN" | jq '.'
  echo ""
fi

# 9. Create NHI Finding Ticket (optional - requires valid integration)
if [ ! -z "$INTEGRATION_ID" ] && [ "$INTEGRATION_ID" != "null" ]; then
  echo -e "${GREEN}9. Create NHI Finding Ticket${NC}"
  TICKET_RESPONSE=$(curl -s -X POST "$BASE_URL/api/tickets" \
    -H "Authorization: Bearer $TOKEN" \
    -H "Content-Type: application/json" \
    -d "{
      \"jira_integration_id\": \"$INTEGRATION_ID\",
      \"jira_project_key\": \"PROJ\",
      \"title\": \"Stale Service Account: svc-deploy-prod\",
      \"description\": \"This service account has not been used in 90 days and should be deactivated\",
      \"finding_type\": \"stale_account\",
      \"severity\": \"high\"
    }")
  echo "$TICKET_RESPONSE" | jq '.'
  
  TICKET_ID=$(echo "$TICKET_RESPONSE" | jq -r '.data.id // empty')
  echo -e "Ticket ID: ${BLUE}$TICKET_ID${NC}\n"
fi

# 10. Get Recent Tickets
echo -e "${GREEN}10. Get Recent Tickets${NC}"
curl -s -X GET "$BASE_URL/api/tickets/recent?limit=10" \
  -H "Authorization: Bearer $TOKEN" | jq '.'
echo ""

# 11. Health Check (no auth required)
echo -e "${GREEN}11. Health Check${NC}"
curl -s -X GET "$BASE_URL/health" | jq '.'
echo ""

# 12. External API Status (no auth required)
echo -e "${GREEN}12. External API Status${NC}"
curl -s -X GET "$BASE_URL/api/external/status" | jq '.'
echo ""

# 13. Logout user
echo -e "${GREEN}13. Logout User${NC}"
curl -s -X POST "$BASE_URL/api/auth/logout" \
  -H "Authorization: Bearer $TOKEN" | jq '.'
echo ""

echo -e "${BLUE}=== Test Suite Complete ===${NC}"
