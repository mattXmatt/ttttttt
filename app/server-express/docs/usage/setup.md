# Setup Guide

Complete setup instructions for the AREA backend server.

## Prerequisites

**Required:**
- Node.js (v18+) - `node --version`
- npm (comes with Node.js) - `npm --version`
- PostgreSQL (v12+) - `psql --version` or use Docker
- Git - `git --version`

**Optional:**
- Docker & Docker Compose (easiest database setup)
- VS Code (recommended editor)
- Postman/Insomnia (API testing)

## Installation

### 1. Clone Repository

```bash
git clone <repository-url>
cd area-delivery/app/server-express
```

### 2. Install Dependencies

```bash
npm install
```

Installs Express.js, Prisma, TypeScript, authentication libraries, and dependencies.

### 3. Database Setup

**Easy way (recommended):**

```bash
cd ../..
./area.sh start --back
```

Automatically starts PostgreSQL, MailHog, and backend via Docker Compose.

**Manual PostgreSQL:**

```bash
psql -U postgres
CREATE DATABASE app;
CREATE USER app WITH PASSWORD 'app';
GRANT ALL PRIVILEGES ON DATABASE app TO app;
\q
```

### 4. Environment Configuration

```bash
cp env.example .env
```

Edit `.env` with your configuration:

```env
# Database
DATABASE_URL="postgresql://app:app@localhost:5432/app?schema=public"

# Server
PORT=8080
APP_URL=http://localhost:8080

# CRITICAL: Absolute paths to build output
PROJECT_ROOT=/absolute/path/to/area-delivery/app/server-express/dist
CONFIG_DIR=/absolute/path/to/area-delivery/app/server-express/dist/config

# Security - Generate with: openssl rand -base64 32
JWT_SECRET=your_generated_secret_here
JWT_EXPIRATION=10m
BCRYPT_ROUND=12

# Email (MailHog for local testing)
EMAIL_HOST=mailhog
EMAIL_PORT=1025
EMAIL_SECURE=false
EMAIL_USER=
EMAIL_PASSWORD=
EMAIL_FROM=noreply@area.com

# OAuth Credentials (optional - leave empty initially)
GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=
GITHUB_CLIENT_ID=
GITHUB_CLIENT_SECRET=
DISCORD_CLIENT_ID=
DISCORD_CLIENT_SECRET=
SPOTIFY_CLIENT_ID=
SPOTIFY_CLIENT_SECRET=
```

**Important:**
- `PROJECT_ROOT` and `CONFIG_DIR` must be absolute paths to `dist/` folder
- Generate JWT secret: `openssl rand -base64 32`
- OAuth credentials can be empty initially (system warns but runs)

### 5. Database Migration

```bash
npx prisma generate
npm run migrate:dev
```

Creates all database tables.

### 6. Build Project

```bash
npm run build
```

Compiles TypeScript to JavaScript in `dist/` folder (required for dynamic executor loading).

Verify build:
```bash
ls -la dist/
ls -la dist/config/providers/
```

### 7. Sync Configuration

```bash
npm run sync-db
```

Loads JSON configurations into database.

Expected output:
```
=== AREA Database Sync Tool ===
Syncing all configurations to database...
Synced provider: Discord
Synced provider: GitHub
...
[x] Successfully synced all configurations to database
```

### 8. MailHog Setup

MailHog starts automatically with `./area.sh start` for testing email verification.

**Access:** http://localhost:8025

All emails sent by the application appear in the MailHog web interface.

**Production:** Replace with real SMTP provider (Gmail, SendGrid, etc.) in `.env`.

## OAuth Credentials (Optional)

To enable third-party integrations, obtain OAuth credentials from each provider.

### GitHub

1. Go to https://github.com/settings/developers
2. Click "New OAuth App"
3. Fill in:
   - Application name: `AREA Dev`
   - Homepage URL: `http://localhost:8080`
   - Callback URL: `http://localhost:8080/oauth/github/callback`
4. Copy Client ID and Secret
5. Add to `.env`:
   ```env
   GITHUB_CLIENT_ID=your_client_id
   GITHUB_CLIENT_SECRET=your_client_secret
   ```

### Discord

1. Go to https://discord.com/developers/applications
2. Click "New Application"
3. Go to OAuth2 section
4. Add redirect: `http://localhost:8080/oauth/discord/callback`
5. Copy Client ID and Secret
6. Add to `.env`:
   ```env
   DISCORD_CLIENT_ID=your_client_id
   DISCORD_CLIENT_SECRET=your_client_secret
   ```

### Google

1. Go to https://console.cloud.google.com/
2. Create project and enable Google+ API
3. Create OAuth 2.0 Client ID (Web application)
4. Add redirect URI: `http://localhost:8080/oauth/google/callback`
5. Copy Client ID and Secret
6. Add to `.env`:
   ```env
   GOOGLE_CLIENT_ID=your_client_id
   GOOGLE_CLIENT_SECRET=your_client_secret
   ```

### Spotify

1. Go to https://developer.spotify.com/dashboard
2. Click "Create an app"
3. Add redirect URI: `http://localhost:8080/oauth/spotify/callback`
4. Copy Client ID and Secret
5. Add to `.env`:
   ```env
   SPOTIFY_CLIENT_ID=your_client_id
   SPOTIFY_CLIENT_SECRET=your_client_secret
   ```

## Verification Checklist

Before starting the server:

- [ ] Node.js and npm installed
- [ ] PostgreSQL running
- [ ] `.env` file configured with absolute paths
- [ ] JWT_SECRET generated
- [ ] Database migrations completed
- [ ] Project built (`npm run build`)
- [ ] Configurations synced (`npm run sync-db`)
- [ ] `dist/config/providers/` folder exists

## Troubleshooting

### Database Connection Errors

```
Error: P1001: Can't reach database server
```

**Fix:**
- Check PostgreSQL: `docker ps` or `pg_isready`
- Verify `DATABASE_URL` in `.env`
- Test connection: `psql -U app -d app -c "SELECT 1;"`

### Build Errors

```
Error: Cannot find module 'typescript'
```

**Fix:**
```bash
rm -rf node_modules package-lock.json
npm install
```

### Migration Errors

```
Error: P1003: Database does not exist
```

**Fix:**
```bash
psql -U postgres -c "CREATE DATABASE app;"
npm run migrate:dev
```

### PROJECT_ROOT Errors

```
Error: PROJECT_ROOT is not set
```

**Fix:**
Ensure `.env` has absolute paths:
```env
PROJECT_ROOT=/Users/yourname/projects/area-delivery/app/server-express/dist
CONFIG_DIR=/Users/yourname/projects/area-delivery/app/server-express/dist/config
```

### OAuth Warnings

```
Warning: GITHUB_CLIENT_ID is not set
```

**Note:** This is just a warning. System works without provider credentials, but that provider's authentication won't be available. Follow OAuth setup above to enable.

## Next Steps

- [Running Guide](running.md) - Start the development server
- [API Reference](api-reference.md) - Test API endpoints
- [Architecture](architecture.md) - Understand system components
