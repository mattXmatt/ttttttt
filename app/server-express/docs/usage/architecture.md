# System Architecture

How AREA works under the hood.

## Overview

```mermaid
graph TB
    Client[User/Client] --> API[Express API]
    API --> Auth[Auth Layer]
    API --> Controllers
    Controllers --> Services
    Services --> DB[(PostgreSQL)]

    Engine[Execution Engine] --> DB
    Engine --> Executors
    Executors --> APIs[External APIs]
```

**Main components:**
- **API Layer** - Express routes, controllers, auth middleware
- **Services** - Business logic (auth, applets, integrations)
- **Database** - PostgreSQL with Prisma ORM
- **Execution Engine** - Background process that runs applets
- **Executors** - Dynamically loaded code that talks to external APIs

## Authentication

Two types of OAuth connections:

```mermaid
graph LR
    User --> Type{Type?}
    Type -->|AUTH| Login[Platform Login]
    Type -->|SERVICE| Connect[Service Connection]
```

**AUTH** - User logs into AREA (e.g., "Sign in with Google")
**SERVICE** - User connects a service for applets (e.g., "Connect GitHub")

## Configuration System

All providers, services, triggers, and actions are defined in JSON files.

**On server start:**
1. Read JSON configs from `src/config/providers/`
2. Sync to database
3. Load executors
4. Start execution engine

## Execution Engine

The core automation system - runs in the background every 10 seconds.

```mermaid
graph LR
    Start[Every 10s] --> Check[Get Active Applets]
    Check --> Poll[Check Triggers]
    Poll --> Fire{Triggered?}
    Fire -->|Yes| Actions[Run Actions]
    Fire -->|No| Start
    Actions --> Start
```

**How it works:**
1. Polls every 10 seconds
2. Fetches active applets
3. Checks if trigger interval passed (e.g., check GitHub every 60s)
4. Executes trigger dynamically
5. If trigger fires, evaluates conditions
6. Runs actions in sequence
7. Records execution result

## Dynamic Executors

Triggers and actions are loaded at runtime from compiled `.js` files.

**Example:** `github_new_push` -> `config/providers/github/github/triggers/new-push.js`

Executors are cached after first load.

## Variable Replacement

Actions support dynamic variables replaced before execution:

- `{{config.field}}` - User configuration
- `{{trigger.field}}` - Trigger event data
- `{{action.0.field}}` - Previous action results

**Example:**
```json
{"message": "{{trigger.pusher}} pushed to {{trigger.repository}}"}
```

Becomes:
```json
{"message": "john_doe pushed to myrepo"}
```

## Data Flow Example

**Workflow:** New GitHub push -> Send Discord DM

```mermaid
graph LR
    GitHub[Check GitHub] --> New{New Push?}
    New -->|Yes| Discord[Send Discord DM]
    New -->|No| Done
    Discord --> Done
```

1. Engine checks GitHub for new commits
2. If found, trigger fires with commit data
3. Variables replaced in Discord message
4. Discord DM sent
5. Execution marked SUCCESS

## Database Schema

```mermaid
graph TB
    User[User] --> Applet
    User --> OAuth[OAuthConnection]
    Applet --> Steps[AppletSteps]
    Applet --> Exec[Executions]
    Steps --> Event[Events]
    Steps --> OAuth
```

**Tables:**
- **User** - Accounts (email, password)
- **OAuthConnection** - Provider tokens (AUTH or SERVICE)
- **Applet** - User automations
- **AppletStep** - Trigger + action steps
- **Event** - Available triggers/actions
- **AppletExecution** - Execution history

## Startup Sequence

```mermaid
graph LR
    Start[Start] --> Sync[Sync Configs]
    Sync --> OAuth[Init OAuth]
    OAuth --> Engine[Start Engine]
    Engine --> Listen[Listen :8080]
```

1. Sync JSON configs to database
2. Initialize OAuth providers
3. Preload normalizers and executors
4. Start execution engine loop
5. Listen for HTTP requests

---

**Next:** [Setup Guide](setup.md)
