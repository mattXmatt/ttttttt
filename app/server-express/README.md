# AREA Platform - Backend Server

Welcome to the AREA (Action-REAction) automation platform! This is the Express.js backend server that powers the automation system.

## What is AREA?

AREA is an automation platform similar to IFTTT that connects different services together. It allows you to create automated workflows called **applets** that trigger actions based on events.

**Example workflow:**
> "When someone pushes code to my GitHub repository (trigger), send me a Discord message (action)"

## Core Concepts

- **Provider**: A third-party service that requires authentication (Discord, GitHub, Google, Spotify)
- **Service**: A specific integration that offers triggers and actions
- **Trigger**: An event that starts an automation (e.g., "new GitHub push")
- **Action**: An operation performed when triggered (e.g., "send Discord message")
- **Applet**: A complete automation workflow combining triggers and actions

## Quick Start

### Using area.sh (Recommended)

From the project root:

```bash
# Start all services (backend, frontend, database, MailHog)
./area.sh start

# Or start backend + database only
./area.sh start --back
```

Services available at:
- Backend: **http://localhost:8080**
- Frontend: **http://localhost:8081**
- MailHog: **http://localhost:8025**

### Manual Setup

```bash
cd app/server-express

# Install dependencies
npm install

# Setup database
npx prisma migrate dev
npm run sync-db

# Build the project
npm run build

# Start development server
npm run dev
```

Server runs on **http://localhost:8080** by default.

## Documentation

### User Documentation

Comprehensive guides for understanding, setting up, and using the backend:

1. **[Architecture](docs/usage/architecture.md)** - Understand how the system works with detailed diagrams
2. **[Setup Guide](docs/usage/setup.md)** - Install dependencies and configure the environment
3. **[Running Guide](docs/usage/running.md)** - Start and develop with the server
4. **[API Reference](docs/usage/api-reference.md)** - Complete API endpoints documentation

### Developer Documentation

For building integrations and extending the platform:

1. **[Developer Overview](docs/developer/README.md)** - Introduction to creating integrations
2. **[Providers](docs/developer/providers.md)** - Configure OAuth authentication
3. **[Services](docs/developer/services.md)** - Create service integrations
4. **[Triggers](docs/developer/triggers.md)** - Build trigger events
5. **[Actions](docs/developer/actions.md)** - Build action operations
6. **[Prebuilt Applets](docs/developer/prebuilt-applets.md)** - Create applet templates
7. **[Email Verification Setup](docs/developer/email-verification-setup.md)** - Configure email service

## Technology Stack

- **Runtime**: Node.js with TypeScript
- **Framework**: Express.js
- **Database**: PostgreSQL with Prisma ORM
- **Authentication**: OAuth 2.0 + JWT sessions
- **Security**: Helmet, bcrypt, CORS

## Project Structure

```
server-express/
|-- src/
|   |-- config/
|   |   |-- providers/          # Provider configurations (JSON + executors)
|   |   |   |-- discord/
|   |   |   |-- github/
|   |   |   |-- google/
|   |   |   `-- spotify/
|   |   `-- applets/     # Prebuilt applet templates
|   |-- area/                   # Core automation logic
|   |   |-- executors/          # Executor system
|   |   `-- services/           # Execution engine
|   |-- auth/                   # Authentication & OAuth
|   |-- applet/                 # Applet management
|   |-- service/                # Service management
|   `-- index.ts                # Main entry point
|-- prisma/
|   `-- schema.prisma           # Database schema
|-- docs/
|   |-- usage/                  # User-facing documentation
|   `-- developer/              # Developer documentation
`-- dist/                       # Compiled JavaScript (after build)
```

## Available Commands

### Using area.sh (from project root)

```bash
# Services
./area.sh start            # Start all services
./area.sh start --back     # Start backend + database only
./area.sh start --front    # Start frontend only
./area.sh stop             # Stop all services
./area.sh restart          # Restart all services
./area.sh logs             # View logs

# Testing
./area.sh test             # Run tests
./area.sh test --watch     # Run tests in watch mode
./area.sh test --coverage  # Run tests with coverage

# Other
./area.sh mobile           # Build mobile APK
./area.sh reset            # Reset database
./area.sh clean            # Remove containers & images
```

### NPM Commands (backend only)

```bash
# Development
npm run dev                # Start dev server with hot reload

# Database
npm run migrate:dev        # Run Prisma migrations in development
npm run migrate:deploy     # Deploy migrations to production
npm run sync-db            # Sync JSON configs to database

# Build & Deploy
npm run build              # Compile TypeScript to dist/
npm run start              # Run production server

# Testing
npm test                   # Run tests once
npm run test:watch         # Run tests in watch mode
npm run test:coverage      # Run tests with coverage
```

## Environment Setup

1. Copy the example environment file:
   ```bash
   cp env.example .env
   ```

2. Configure required variables in `.env`:
   ```env
   DATABASE_URL="postgresql://app:app@localhost:5432/app?schema=public"
   PORT=8080
   APP_URL=http://localhost:8080
   PROJECT_ROOT=/absolute/path/to/dist
   CONFIG_DIR=/absolute/path/to/dist/config
   JWT_SECRET=your_generated_secret
   JWT_EXPIRATION=10m

   # Email configuration (MailHog for local testing)
   EMAIL_HOST=mailhog
   EMAIL_PORT=1025
   EMAIL_FROM=noreply@area.com
   ```

3. (Optional) Add OAuth provider credentials for third-party integrations
4. (Optional) Start MailHog for email testing: http://localhost:8025

See the [Setup Guide](docs/usage/setup.md) for detailed instructions.

## Testing the API

### Quick Health Check

```bash
curl http://localhost:8080/ping
# Returns: pong
```

### Register a User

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

### List Services

```bash
curl http://localhost:8080/services
```

See the [API Reference](docs/usage/api-reference.md) for complete endpoint documentation.

## Key Features

- **Configuration-Driven**: All integrations defined in JSON files
- **Dynamic Executor Loading**: Runtime loading of trigger/action implementations
- **Background Execution Engine**: Continuous monitoring and execution of applets
- **OAuth 2.0 Support**: Secure authentication with 19+ providers
- **Email Verification System**: Handle OAuth providers without email addresses
- **Variable System**: Dynamic data replacement in action configurations
- **Webhook Support**: Receive events from external services
- **MailHog Integration**: Local email testing with web UI

## Architecture Highlights

### Configuration System
All providers, services, triggers, and actions are defined declaratively in JSON files under `src/config/`. On startup, these configs are synced to the database.

### Execution Engine
A background process that continuously polls active applets, executes triggers, evaluates conditions, and runs actions in sequence.

### Dynamic Executors
Trigger and action implementations are dynamically loaded from compiled JavaScript files at runtime, enabling flexible integration development.

See [Architecture Documentation](docs/usage/architecture.md) for detailed diagrams and explanations.

## Common Issues

### Build Required
The executor system loads from `dist/` - always run `npm run build` after changes to TypeScript executors.

### Config Sync
Changes to JSON configs require `npm run sync-db` or server restart to take effect.

### Port Conflicts
If port 8080 is in use:
```bash
lsof -ti:8080 | xargs kill -9  # Kill process on 8080
# Or change PORT in .env
```

See [Troubleshooting](docs/usage/running.md#troubleshooting) for more solutions.

## Development Workflow

1. Make changes to source code in `src/`
2. For TypeScript executors: run `npm run build`
3. For JSON configs: run `npm run sync-db`
4. Test via API calls or Prisma Studio (`npx prisma studio`)
5. Check logs for execution engine activity

## Contributing

### Adding a New Integration

1. Create provider configuration in `src/config/providers/{provider}/`
2. Add service configuration with triggers and actions
3. Implement executors in TypeScript
4. Build and sync: `npm run build && npm run sync-db`
5. Test the integration

See [Developer Documentation](docs/developer/README.md) for detailed guides.

## Production Deployment

1. Set proper environment variables (use secrets management, not `.env`)
2. Build the application: `npm run build`
3. Run migrations: `npm run migrate:deploy`
4. Start with process manager (PM2, systemd, etc.)
5. Monitor `/ping` endpoint for health checks
6. Use HTTPS and proper CORS configuration

## Additional Resources

- **Database GUI**: `npx prisma studio` - View/edit data at http://localhost:5555
- **Example Integrations**: Check `src/config/providers/discord/` and `src/config/providers/github/`
- **Prebuilt Applets**: See `src/config/applets/github-push-to-discord-dm.json`

## Support

For issues, questions, or contributions:
- Review the [documentation](docs/usage/README.md)
- Check existing configurations in `src/config/providers/`
- Consult the [API Reference](docs/usage/api-reference.md)

---

**Ready to get started?** Follow the [Setup Guide](docs/usage/setup.md) ->
