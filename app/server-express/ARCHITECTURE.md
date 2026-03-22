# Server-Express Architecture

## Overview

Express.js-based automation platform backend implementing IFTTT-like applet execution with plugin-based architecture. Supports OAuth 2.0 authentication with 13+ providers and dynamic executor loading for service integrations.

## Technology Stack

- **Framework**: Express.js 4.19.2
- **Language**: TypeScript 5.6.3
- **Database**: PostgreSQL with Prisma ORM 6.19.2
- **Authentication**: JWT + OAuth 2.0
- **Runtime**: Node.js 20+ (Alpine)

## System Architecture

```mermaid
graph TB
    subgraph "Clients"
        Web[Web Client]
        Mobile[Mobile App]
    end

    subgraph "API Layer"
        Express[Express Server]
        Middleware[Middleware]
    end

    subgraph "Business Logic"
        Controllers[Controllers]
        Services[Services]
        Repositories[Repositories]
    end

    subgraph "Core Systems"
        Executor[Executor System]
        Engine[Execution Engine]
        ConfigLoader[Config Loader]
        Webhooks[Webhook Receiver]
    end

    subgraph "Data"
        Prisma[Prisma ORM]
        DB[(PostgreSQL)]
    end

    subgraph "External"
        OAuth[OAuth Providers]
        APIs[Service APIs]
    end

    Web --> Express
    Mobile --> Express
    Express --> Middleware
    Middleware --> Controllers
    Controllers --> Services
    Services --> Repositories
    Services --> Executor
    Services --> Engine

    Repositories --> Prisma
    Prisma --> DB

    Executor --> APIs
    Services --> OAuth
    Webhooks --> APIs
```

## Layered Architecture

Pattern: **MVC + Repository**

```
Routes → Controllers → Services → Repositories → Prisma → PostgreSQL
```

Each domain module follows this structure:
- `module.routes.ts`: Express router
- `module.controller.ts`: HTTP request handlers
- `module.service.ts`: Business logic
- `module.repository.ts`: Database access
- `module.interface.ts`: TypeScript interfaces

## Directory Structure

```
src/
├── index.ts                    # Entry point
├── startup.ts                  # Initialization orchestrator
├── env.ts                      # Environment configuration
├── config/
│   ├── providers/              # OAuth provider configurations
│   │   ├── discord/
│   │   │   ├── provider.json
│   │   │   ├── oauth-userinfo-normalizer.ts
│   │   │   └── discord/
│   │   │       ├── service.json
│   │   │       ├── actions/    # Action executors (.ts)
│   │   │       └── triggers/   # Trigger executors (.ts)
│   │   └── [13+ other providers]/
│   ├── applets/                # Prebuilt applet templates
│   ├── config-loader.service.ts
│   └── sql-sync.service.ts
├── auth/                       # Authentication module
├── execution/                  # Execution engine
│   ├── execution-engine.service.ts
│   ├── executor.ts
│   ├── condition-evaluator.ts
│   └── variable-replacer.ts
├── webhook/                    # Webhook handling
├── applet/                     # Applet CRUD
├── service/                    # Service management
├── provider/                   # Provider management
├── event/                      # Event management
├── user/                       # User management
└── middleware/                 # Express middleware

prisma/
├── schema.prisma               # Database schema
├── migrations/                 # Migration history
└── sql/                        # Seed scripts
    ├── 1-providers.sql
    ├── 2-services.sql
    └── 3-events.sql
```

## Authentication

### Email/Password
- Endpoint: `POST /auth/register`, `POST /auth/login`
- Password hashing: bcrypt (8 rounds dev, 12 rounds prod)
- JWT generation: 30-day expiration
- Storage: HttpOnly cookies

### OAuth 2.0

Supported providers: GitHub, Google, Discord, Spotify, Twitch, Microsoft, Notion, Reddit, GitLab, Todoist, Slack, Trello, Dropbox, Linear

**Flow**:
1. Client requests authUrl: `POST /auth/oauth/login {provider}`
2. Backend creates `PendingOAuth` and returns authUrl
3. User authorizes on provider
4. Provider redirects to `GET /auth/:provider/callback?code=xxx`
5. Backend exchanges code for access token
6. Backend fetches and normalizes user info
7. Backend creates/links User and OAuthConnection
8. Backend generates JWT and sets cookie

**Normalizers**: Provider-specific user info normalization in `oauth-userinfo-normalizer.ts`

## Plugin-Based Executor System

### Configuration-Driven
- `provider.json`: Provider metadata (OAuth URLs, scopes)
- `service.json`: Service definition (name, webhook support)
- SQL seeds: Event definitions (triggers/actions)

### Dynamic Loading
- Executors cached in Map<string, any>
- Runtime loading via `import()` from compiled dist/
- File discovery: recursive search through provider directories

###Executor Interface

**Trigger**:
```typescript
execute(connection, configuration, context?, triggerState?) {
  return { triggered: boolean, data?: object, state?: object };
}
```

**Action**:
```typescript
execute(connection, configuration, context?) {
  return { success: boolean, [key: string]: any };
}
```

## Execution Engine

Background service running on 10-second intervals.

**Process**:
1. Fetch active applets with trigger steps
2. Skip webhook-based triggers
3. Load and execute trigger executor
4. Evaluate conditions
5. If triggered and conditions met, execute actions sequentially
6. Save `AppletExecution` record

**Webhook Flow** (bypasses polling):
1. Receive `POST /webhooks/:service/:event`
2. Normalize payload with provider-specific normalizer
3. Find matching applets
4. Execute actions for each applet

**Variable Replacement**: `{{trigger.field}}`, `{{config.field}}`, `{{previous.0.field}}`

**Condition Operators**: `equals`, `not_equals`, `contains`, `not_contains`, `greater_than`, `less_than`, `matches_regex`

## Database Schema (Prisma)

**Core Models**:
- **User**: id, email, password, firstName, lastName, isVerified
- **Provider**: id, name, displayName, requiresOAuth, authorizationUrl, tokenUrl, defaultScope
- **Service**: id, name, displayName, isWebhook, webhookUrl, providerId
- **Event**: id, name, type (TRIGGER|ACTION), parametersSchema, pollInterval, serviceId
- **Applet**: id, name, userId, isPublic, isActive, totalRuns, lastRunAt
- **AppletStep**: id, appletId, eventId, connectionId, type, execIndex, configuration, conditions, triggerState
- **OAuthConnection**: id, userId, providerId, serviceId, accessToken, refreshToken, expiresAt, scope
- **AppletExecution**: id, appletId, status, error, triggerData, stepResults, createdAt

**Relationships**:
- User → Applet (one-to-many)
- User → OAuthConnection (one-to-many)
- Provider → Service (one-to-many)
- Service → Event (one-to-many)
- Applet → AppletStep (one-to-many)
- Event → AppletStep (one-to-many)

## API Endpoints

**Authentication**:
- `POST /auth/register`, `POST /auth/login`, `GET /auth/me`, `POST /auth/logout`
- `POST /auth/oauth/login`, `GET /auth/:provider/callback`

**Resources**:
- `/service/*` - Service CRUD
- `/applet/*` - Applet CRUD
- `/provider/*` - Provider CRUD
- `/event/*` - Event CRUD
- `/user/*` - User CRUD

**Core AREA**:
- `GET /providers`, `GET /services`
- `POST /connect`, `GET /connections`, `DELETE /connections/:id`
- `GET /prebuilt`, `POST /applets`, `GET /applets`
- `POST /webhooks/:service/:event`

**Utility**:
- `GET /ping`, `GET /about.json`

## Startup Sequence

1. `SqlSyncService.syncAll()` - Execute SQL seed scripts
2. `ConfigLoaderService.loadPrebuiltApplets()` - Load JSON applets
3. `initializeOAuthProviders()` - Build OAuth config from env vars
4. `OAuthUserInfoNormalizerLoader.preloadNormalizers()`
5. `Executor.preloadExecutors()` - Cache all executors
6. `WebhookNormalizerLoader.preloadNormalizers()`
7. `executionEngine.start()` - Begin background polling
8. Express server listens on port 8080

## Security

- **CORS**: Origin whitelist with credentials
- **Helmet**: Security headers
- **JWT**: Stateless authentication, 30-day expiration
- **Bcrypt**: Password hashing
- **OAuth tokens**: Stored encrypted in database
- **Input validation**: Prevents SQL injection
- **Resource ownership**: userId verification

## Performance

- **Executor caching**: Avoid repeated file I/O
- **Prisma connection pooling**
- **Indexed database queries**
- **Asynchronous execution engine**
- **Webhook real-time processing**

## Scalability

- **Stateless API**: Horizontal scaling
- **Database-driven state**: PostgreSQL with read replicas
- **Dockerized**: Environment-based configuration
- **Microservices-ready**: Can separate execution engine into dedicated service
