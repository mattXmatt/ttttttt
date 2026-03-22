# API Reference

All available API endpoints and how to test them.

## Base URL

```
http://localhost:8080
```

## API Structure

| Category | Path | Purpose |
|----------|------|---------|
| Health | `/ping`, `/` | Health check |
| Auth | `/auth/*` | Register, login, logout |
| OAuth | `/oauth/:provider/*` | OAuth flow (authorize, callback) |
| Services | `/services/*` | Services, triggers, actions |
| Applets | `/applets/*` | Applet CRUD operations |
| Area | `/area/*` | Connections, webhooks |

## Authentication

### Session Cookie (after login)

Server sets session cookie after successful login/registration.

### JWT Token (Authorization header)

```bash
curl -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  http://localhost:8080/api/endpoint
```

---

## Health Check

### GET /ping

```bash
curl http://localhost:8080/ping
# Response: pong
```

### GET /

```bash
curl http://localhost:8080/
```

**Response:**
```json
{
  "name": "server-express",
  "message": "OK"
}
```

---

## Authentication

### POST /auth/register

Create new user account.

```bash
curl -X POST http://localhost:8080/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "user@example.com",
    "password": "securePassword123",
    "name": "John",
    "surname": "Doe"
  }'
```

**Request:** `email`, `password`, `name`, `surname` (all required)

**Response (200):**
```json
{
  "success": true,
  "user": {"id": 1, "email": "user@example.com", "name": "John", "surname": "Doe"},
  "sessionToken": "jwt_token_here"
}
```

**Response (400):** `{"error": "User with this email already exists"}`

### POST /auth/login

Login with email and password.

```bash
curl -X POST http://localhost:8080/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email": "user@example.com", "password": "securePassword123"}'
```

**Request:** `email`, `password` (both required)

**Response (200):** Same as register

**Response (401):** `{"error": "Invalid credentials"}`

### POST /auth/logout

Logout and invalidate session.

```bash
curl -X POST http://localhost:8080/auth/logout \
  -H "Cookie: sessionToken=YOUR_SESSION_TOKEN"
```

**Response (200):**
```json
{"success": true, "message": "Logged out successfully"}
```

### Email Verification

Handle email verification for OAuth logins without email addresses.

#### POST /auth/verify-email/send

Send verification code to email.

```bash
curl -X POST http://localhost:8080/auth/verify-email/send \
  -H "Content-Type: application/json" \
  -d '{"pendingId": "clxxxxxxxxxxxxxx", "email": "user@example.com"}'
```

**Request:** `pendingId` (from OAuth response), `email` (both required)

**Response (200):** `{"success": true, "message": "Verification code sent"}`

**Response (400):** `{"success": false, "message": "Invalid email format"}`

#### POST /auth/verify-email/validate

Validate verification code and complete OAuth account linking.

```bash
curl -X POST http://localhost:8080/auth/verify-email/validate \
  -H "Content-Type: application/json" \
  -d '{"pendingId": "clxxxxxxxxxxxxxx", "email": "user@example.com", "code": "123456"}'
```

**Request:** `pendingId`, `email`, `code` (6-digit, all required)

**Response (200):** Same as login (includes user and sessionToken)

**Response (400):** `{"success": false, "message": "Invalid or expired verification code"}`

**Notes:**
- Verification codes expire after 10 minutes
- Pending OAuth connections expire after 15 minutes

---

## OAuth

### GET /oauth/:provider/authorize

Redirect to provider's OAuth authorization page.

**Supported providers:** `google`, `github`, `discord`, `spotify`

```bash
# Service connection (for applets)
curl http://localhost:8080/oauth/github/authorize?type=service

# Authentication (platform login)
curl http://localhost:8080/oauth/google/authorize?type=auth
```

**Query params:**
- `type`: `auth` (platform login) or `service` (applet connection)
- `serviceId`: (optional) Specific service ID for service-type OAuth

**Response:** Redirects to provider's OAuth page, then back to callback URL.

### GET /oauth/:provider/callback

Callback endpoint after OAuth authorization (handled automatically).

---

## Services

### GET /services

Get all available services.

```bash
curl http://localhost:8080/services
```

**Response:**
```json
{
  "success": true,
  "result": [
    {
      "id": "service_uuid",
      "name": "github",
      "displayName": "GitHub",
      "description": "GitHub integration",
      "requiresOAuth": true,
      "isActive": true,
      "supportWebhooks": true
    }
  ]
}
```

### GET /services/:id

Get service details including triggers and actions.

```bash
curl http://localhost:8080/services/service_uuid_here
```

**Response:**
```json
{
  "success": true,
  "result": {
    "id": "service_uuid",
    "name": "github",
    "displayName": "GitHub",
    "triggers": [
      {
        "id": "event_uuid",
        "name": "new_push",
        "displayName": "New push to repository",
        "type": "TRIGGER",
        "parametersSchema": {"repository": {"type": "string", "required": true}},
        "pollInterval": 60
      }
    ],
    "actions": [...]
  }
}
```

### GET /services/triggers

Get all available triggers across all services.

```bash
curl http://localhost:8080/services/triggers
```

**Response:**
```json
{
  "success": true,
  "result": [
    {
      "id": "event_uuid",
      "serviceId": "service_uuid",
      "name": "new_push",
      "displayName": "New push to repository",
      "type": "TRIGGER",
      "service": {"name": "github", "displayName": "GitHub"}
    }
  ]
}
```

### GET /services/actions

Get all available actions across all services.

```bash
curl http://localhost:8080/services/actions
```

**Response:** Same format as triggers, with `type: "ACTION"`

---

## Applets

### GET /applets

Get all applets created by authenticated user.

```bash
curl http://localhost:8080/applets \
  -H "Cookie: sessionToken=YOUR_SESSION_TOKEN"
```

**Response:**
```json
{
  "success": true,
  "result": [
    {
      "id": "applet_uuid",
      "name": "GitHub to Discord",
      "description": "Send Discord DM on GitHub push",
      "isActive": true,
      "totalRuns": 5,
      "lastRunStatus": "SUCCESS",
      "createdAt": "2025-10-28T12:00:00Z"
    }
  ]
}
```

### GET /applets/:id

Get applet details including steps.

```bash
curl http://localhost:8080/applets/applet_uuid_here \
  -H "Cookie: sessionToken=YOUR_SESSION_TOKEN"
```

**Response:**
```json
{
  "success": true,
  "result": {
    "id": "applet_uuid",
    "name": "GitHub to Discord",
    "isActive": true,
    "appletSteps": [
      {
        "id": "step_uuid",
        "type": "TRIGGER",
        "event": {"name": "new_push", "displayName": "New push to repository"},
        "configuration": {"repository": "myuser/myrepo"}
      },
      {
        "id": "step_uuid",
        "type": "ACTION",
        "event": {"name": "send_dm", "displayName": "Send Direct Message"},
        "configuration": {
          "botToken": "...",
          "message": "New push to {{trigger.repository}}"
        }
      }
    ]
  }
}
```

### POST /applets

Create new applet.

```bash
curl -X POST http://localhost:8080/applets \
  -H "Content-Type: application/json" \
  -H "Cookie: sessionToken=YOUR_SESSION_TOKEN" \
  -d '{
    "name": "My Automation",
    "description": "Description",
    "isActive": true,
    "steps": [
      {
        "type": "trigger",
        "eventId": "github_new_push",
        "connectionId": "oauth_connection_uuid",
        "configuration": {"repository": "owner/repo"}
      },
      {
        "type": "action",
        "eventId": "discord_send_dm",
        "connectionId": "oauth_connection_uuid",
        "configuration": {
          "botToken": "YOUR_BOT_TOKEN",
          "userId": "DISCORD_USER_ID",
          "message": "New push by {{trigger.pusher}}"
        }
      }
    ]
  }'
```

**Request body:**
```json
{
  "name": "string (required)",
  "description": "string (optional)",
  "isActive": "boolean (default: true)",
  "steps": [
    {
      "type": "trigger|action",
      "eventId": "string (event UUID)",
      "connectionId": "string (OAuth connection UUID, optional)",
      "configuration": "object (depends on event)",
      "conditions": "object (optional, for triggers)",
      "delayMinutes": "number (optional, for actions)"
    }
  ]
}
```

**Response (201):**
```json
{
  "success": true,
  "result": {"id": "applet_uuid", "name": "My Automation", "isActive": true}
}
```

### PUT /applets/:id

Update existing applet.

```bash
curl -X PUT http://localhost:8080/applets/applet_uuid_here \
  -H "Content-Type: application/json" \
  -H "Cookie: sessionToken=YOUR_SESSION_TOKEN" \
  -d '{"name": "Updated Name", "isActive": false}'
```

**Request body (all optional):** `name`, `description`, `isActive`

**Response (200):**
```json
{
  "success": true,
  "result": {"id": "applet_uuid", "name": "Updated Name", "isActive": false}
}
```

### DELETE /applets/:id

Delete applet.

```bash
curl -X DELETE http://localhost:8080/applets/applet_uuid_here \
  -H "Cookie: sessionToken=YOUR_SESSION_TOKEN"
```

**Response (200):**
```json
{"success": true, "message": "Applet deleted successfully"}
```

---

## Area

### GET /area/connections

Get all OAuth connections for authenticated user.

```bash
curl http://localhost:8080/area/connections \
  -H "Cookie: sessionToken=YOUR_SESSION_TOKEN"
```

**Response:**
```json
{
  "success": true,
  "result": [
    {
      "id": "connection_uuid",
      "provider": "github",
      "type": "SERVICE",
      "isActive": true,
      "createdAt": "2025-10-28T12:00:00Z"
    }
  ]
}
```

### POST /area/webhook/:service

Receive webhooks from external services (GitHub, Discord, etc.).

```bash
curl -X POST http://localhost:8080/area/webhook/github \
  -H "Content-Type: application/json" \
  -d '{"repository": {"full_name": "owner/repo"}, "commits": [...], "pusher": {"name": "john_doe"}}'
```

Configure this URL in the external service's webhook settings.

---

## Testing

### Postman/Insomnia

**Setup:**
1. Environment variables: `baseUrl` = `http://localhost:8080`, `sessionToken` (set after login)
2. Create requests for register, login, list services, create applet

**Example flow:**
1. POST `{{baseUrl}}/auth/register` -> save `sessionToken`
2. GET `{{baseUrl}}/services`
3. POST `{{baseUrl}}/applets` with header `Cookie: sessionToken={{sessionToken}}`

### curl Script

```bash
#!/bin/bash

BASE_URL="http://localhost:8080"

# Register
REGISTER_RESPONSE=$(curl -s -X POST "$BASE_URL/auth/register" \
  -H "Content-Type: application/json" \
  -d '{"email": "test@example.com", "password": "password123", "name": "Test", "surname": "User"}')

SESSION_TOKEN=$(echo $REGISTER_RESPONSE | jq -r '.sessionToken')

# List services
curl -s "$BASE_URL/services" | jq '.'

# Get triggers
curl -s "$BASE_URL/services/triggers" | jq '.'

# List applets
curl -s "$BASE_URL/applets" -H "Cookie: sessionToken=$SESSION_TOKEN" | jq '.'
```

---

## Error Responses

All errors follow this format:

```json
{"error": "Error message description"}
```

**HTTP Status Codes:**
- `200 OK` - Successful request
- `201 Created` - Resource created
- `400 Bad Request` - Invalid request data
- `401 Unauthorized` - Authentication required/invalid
- `403 Forbidden` - Not authorized
- `404 Not Found` - Resource doesn't exist
- `500 Internal Server Error` - Server error

---

## Next Steps

- [Architecture](architecture.md) - Understand request flow
- [Setup Guide](setup.md) - Configure OAuth providers
- [Running Guide](running.md) - Development tips
- [Developer Docs](../developer/README.md) - Build integrations

## Additional Resources

- **Prisma Studio**: `npx prisma studio` -> http://localhost:5555
- **OpenAPI/Swagger**: Consider adding API documentation generation
- **Rate Limiting**: Implement for production use
