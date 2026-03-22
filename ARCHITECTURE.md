# Area Platform Architecture

## Overview

Automation platform enabling users to create workflows (applets) connecting third-party services. System comprises three components: Flutter mobile app, React web client, and Express.js backend with PostgreSQL.

**Applet Structure**:
- **Trigger**: Event initiating workflow (e.g., "GitHub push")
- **Actions**: Responses to trigger (e.g., "Discord message")

## Technology Stack

| Component | Technology |
|-----------|------------|
| Mobile App | Flutter 3.5.3, Dart, Provider pattern |
| Web Client | React 19.1.1, TypeScript 5.8.3, Vite 7.1.7, Context API |
| Backend | Express.js 4.19.2, TypeScript 5.6.3, Prisma ORM |
| Database | PostgreSQL |
| Authentication | JWT + OAuth 2.0 (13+ providers) |

## System Architecture

```mermaid
graph TB
    subgraph "Clients"
        Mobile[Mobile App]
        Web[Web Client]
    end

    subgraph "Backend"
        API[API Server]
        Engine[Execution Engine]
        Webhooks[Webhook Receiver]
    end

    subgraph "Data"
        DB[(PostgreSQL)]
        Cache[Executor Cache]
    end

    subgraph "External"
        OAuth[OAuth Providers]
        ServiceAPIs[Service APIs]
    end

    Mobile -->|HTTPS/REST| API
    Web -->|HTTPS/REST| API

    API --> DB
    API --> Cache
    API --> OAuth

    Engine --> ServiceAPIs
    Engine --> DB
    Engine --> Cache

    Webhooks --> ServiceAPIs
    Webhooks --> DB
```

## Authentication Flow

### Cross-Platform Session Management

**Mobile**: JWT stored in encrypted keychain, sent via Authorization header
**Web**: JWT in HttpOnly cookies with `withCredentials`
**Backend**: JWT validation middleware on protected routes

### OAuth 2.0 Flow

1. Client requests authUrl: `POST /auth/oauth/login {provider}`
2. Backend creates PendingOAuth, returns authUrl
3. User authorizes on provider
4. Provider redirects:
   - **Mobile**: `area://auth/callback?token=xxx` (deep link)
   - **Web**: `/auth/callback?token=xxx` (route)
5. Backend exchanges code for access token
6. Backend fetches and normalizes user info
7. Backend creates/links User and OAuthConnection
8. Backend generates JWT
9. Client stores JWT securely

## Applet Execution

### Polling (10s intervals)

```
1. Fetch active applets with non-webhook triggers
2. Load trigger executor from cache/filesystem
3. Execute trigger with OAuth connection
4. If triggered:
   a. Evaluate conditions
   b. If conditions met:
      i.  Load action executors
      ii. Replace variables ({{trigger.field}})
      iii. Execute actions sequentially
      iv. Save AppletExecution record
```

### Webhooks (real-time)

```
1. Receive POST /webhooks/:service/:event
2. Normalize payload with provider-specific normalizer
3. Find matching applets
4. For each applet:
   a. Evaluate conditions
   b. Execute actions if conditions met
   c. Save execution record
5. Return 200 OK
```

## Component Integration

### Mobile App
- **State**: Provider pattern (theme, gradient, font)
- **Storage**: flutter_secure_storage for JWT
- **Deep Links**: area:// scheme for OAuth callback
- **Platform**: Android (NDK 27.0.12077973), iOS

### Web Client
- **State**: Context API for authentication
- **Storage**: HttpOnly cookies via Axios withCredentials
- **Routing**: React Router with Layout pattern
- **Build**: Vite with HMR on port 8081

### Backend Server
- **Architecture**: MVC + Repository pattern
- **Execution**: Plugin-based executor system
- **Config**: JSON providers/services + SQL seeds
- **Startup**: SQL sync → Config load → OAuth init → Executor preload → Engine start

## Database Schema (Core Models)

- **User**: Authentication and profile
- **Provider**: OAuth provider configuration
- **Service**: Integration service definition
- **Event**: Triggers and actions
- **Applet**: User workflow definition
- **AppletStep**: Workflow steps with configuration
- **OAuthConnection**: User OAuth tokens
- **AppletExecution**: Execution history and results

**Relationships**: User → Applet → AppletStep ← Event ← Service ← Provider

## API Endpoints

**Authentication**:
- `POST /auth/register`, `POST /auth/login`, `GET /auth/me`
- `POST /auth/oauth/login`, `GET /auth/:provider/callback`

**Resources**:
- `/service/*`, `/applet/*`, `/provider/*`, `/event/*`, `/user/*`

**Core**:
- `GET /providers`, `GET /services`, `GET /prebuilt`
- `POST /connect`, `GET /connections`
- `POST /applets`, `GET /applets`
- `POST /webhooks/:service/:event`

## Security

- **Transport**: HTTPS/TLS
- **Authentication**: JWT (30-day expiration)
- **Storage**: Encrypted keychain (iOS), EncryptedSharedPreferences (Android), HttpOnly cookies (web)
- **Passwords**: bcrypt (12 rounds production)
- **CORS**: Origin whitelist with credentials
- **Headers**: Helmet security headers
- **Authorization**: Resource ownership validation

## Deployment

### Development
- Backend: `npm run dev` (ts-node-dev, port 8080)
- Web: `npm run dev` (Vite, port 8081)
- Mobile: `flutter run`
- Database: Local PostgreSQL or Docker
- Tunneling: ngrok for OAuth callbacks

### Production
- Backend: Docker containers behind load balancer
- Web: Static files via CDN
- Mobile: App Store (iOS) / Play Store (Android)
- Database: PostgreSQL with read replicas
- Execution Engine: Separate service or embedded

### Docker Compose
```yaml
services:
  server: Node 22 Alpine, port 8080
  web: Node 24 Alpine, port 8081
  db: PostgreSQL 14, port 5432
  mobile: Flutter build (APK output)
```

## Service Integrations

**30+ Services**: Discord, GitHub, GitLab, Spotify, Twitch, Google Suite, Microsoft Office, Notion, Slack, Trello, Reddit, Todoist, Dropbox, Linear, Epic Games, Steam, Withings, Strava, and others

**13+ OAuth Providers**: GitHub, Google, Discord, Spotify, Twitch, Microsoft, Notion, Reddit, GitLab, Todoist, Slack, Trello, Dropbox, Linear

## Performance

- **API Response**: < 200ms typical
- **Polling Interval**: 10s configurable
- **Webhook Latency**: < 1s
- **Caching**: In-memory executor cache
- **Database**: Connection pooling, indexed queries

## Scalability

- **API**: Stateless, horizontally scalable
- **Database**: PostgreSQL with read replicas
- **Execution Engine**: Can be separated into dedicated service
- **CDN**: Static asset distribution
- **Mobile**: App store distribution

---

**Component Documentation**:
- [MobilApp Architecture](./app/MobilApp/ARCHITECTURE.md)
- [ClientWeb Architecture](./app/ClientWeb/ARCHITECTURE.md)
- [Server-Express Architecture](./app/server-express/ARCHITECTURE.md)
