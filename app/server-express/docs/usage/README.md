# User Guide

Welcome to the AREA backend user documentation! This guide will help you understand, set up, and use the backend server.

> **Note**: For a quick overview, see the [main README](../../README.md) at the root of the server-express directory.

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

1. **[Architecture](architecture.md)** - Understand how the system works
2. **[Setup](setup.md)** - Install dependencies and configure the environment
3. **[Running](running.md)** - Start the development server
4. **[API Reference](api-reference.md)** - Test the API endpoints

## Technology Stack

- **Runtime**: Node.js with TypeScript
- **Framework**: Express.js
- **Database**: PostgreSQL with Prisma ORM
- **Authentication**: OAuth 2.0 + JWT sessions
- **Security**: Helmet, bcrypt, CORS

## Documentation Structure

```
server-express/
|-- README.md                    # Main project README
|-- docs/
|   |-- usage/                   # User-facing documentation (you are here)
|   |   |-- README.md            # This file - overview and quick start
|   |   |-- architecture.md      # System architecture with diagrams
|   |   |-- setup.md             # Environment setup guide
|   |   |-- running.md           # How to run and develop
|   |   `-- api-reference.md     # API routes and testing
|   |
|   `-- developer/               # Developer documentation
|       |-- README.md            # Integration development overview
|       |-- providers.md         # Creating OAuth providers
|       |-- services.md          # Creating services
|       |-- triggers.md          # Creating triggers
|       `-- actions.md           # Creating actions
```

## Getting Help

- Check the documentation in this folder
- Review the example configurations in `src/config/providers/`
- Look at existing integrations (Discord, GitHub) as reference

---

**Ready to get started?** Continue to [Architecture](architecture.md) ->
