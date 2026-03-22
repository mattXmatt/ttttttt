# Running the AREA Project

How to run the AREA platform using the `area.sh` control script.

## Prerequisites

Complete the [Setup Guide](setup.md) first.

## Quick Start

From project root:

```bash
# Start all services
./area.sh start

# Start backend + database only
./area.sh start --back

# Start and follow logs
./area.sh start --debug
```

**Services:**
- Backend: http://localhost:8080
- Frontend: http://localhost:8081
- Database: PostgreSQL on port 5432
- MailHog: http://localhost:8025

## Commands

### Starting Services

```bash
./area.sh start              # All services
./area.sh start --back       # Backend + database
./area.sh start --front      # Frontend only
./area.sh start --debug      # Start and follow logs
```

### Stopping Services

```bash
./area.sh stop               # Stop all
./area.sh restart            # Restart all
```

### Viewing Logs

```bash
./area.sh logs               # Follow logs
```

Press `Ctrl+C` to stop viewing (services keep running).

### Running Tests

```bash
./area.sh test               # Run all tests once
./area.sh test --watch       # Watch mode
./area.sh test --coverage    # With coverage report
```

### Database Management

```bash
./area.sh reset              # Reset database (deletes all data)
```

### Building Mobile App

```bash
./area.sh mobile             # Build Android APK
```

Output: `app/build/app-release.apk`

### Cleanup

```bash
./area.sh clean              # Remove containers and images
```

## Development Workflow

### Backend Changes

1. Edit files in `app/server-express/src/`
2. For executor changes, rebuild:
   ```bash
   cd app/server-express
   npm run build
   ```
3. Restart backend:
   ```bash
   ./area.sh restart
   ```

### Frontend Changes

Frontend has hot-reload. Just save files in `app/ClientWeb/src/` and changes appear automatically.

### Configuration Changes

When adding or modifying JSON configs in `src/config/providers/`:

```bash
cd app/server-express
npm run build                # Rebuild to copy configs
npm run sync-db              # Sync to database
cd ../..
./area.sh restart            # Restart services
```

### Database Operations

**View database:**

```bash
cd app/server-express
npx prisma studio            # Opens http://localhost:5555
```

**Apply migrations:**

After modifying `prisma/schema.prisma`:

```bash
cd app/server-express
npx prisma migrate dev --name description_of_change
```

**Reset database:**

```bash
./area.sh reset              # Deletes all data, recreates schema
```

## Manual Development (Without Docker)

### Backend Only

```bash
cd app/server-express
npm install
npx prisma generate
npm run migrate:dev
npm run build
npm run sync-db
npm run dev                  # Starts on http://localhost:8080
```

### Frontend Only

```bash
cd app/ClientWeb
npm install
npm run dev                  # Starts on http://localhost:8081
```

## Verification

### Health Check

```bash
curl http://localhost:8080/ping
# Expected: pong

curl http://localhost:8080/
# Expected: {"name":"server-express","message":"OK"}
```

### Check Services

```bash
docker ps
# Should show: app-server-1, app-web-client-1, app-db-1, app-mailhog-1
```

### Check Logs

```bash
./area.sh logs
```

Look for:
```
[server] listening on http://0.0.0.0:8080
AREA system initialized, all systems online
Area Core started
```

## Environment Variables

Key variables in `app/server-express/.env`:

| Variable | Purpose | Example |
|----------|---------|---------|
| `DATABASE_URL` | PostgreSQL connection | `postgresql://user:password@db:5432/area` |
| `PORT` | Backend port | `8080` |
| `APP_URL` | Backend URL | `http://localhost:8080` |
| `FRONTEND_URL` | Frontend URL | `http://localhost:8081` |
| `PROJECT_ROOT` | Compiled code directory | `/app/dist` |
| `CONFIG_DIR` | Config directory | `/app/dist/config` |
| `JWT_SECRET` | Session signing key | `random_base64_string` |
| `*_CLIENT_ID` | OAuth client IDs | `your_client_id` |
| `*_CLIENT_SECRET` | OAuth secrets | `your_client_secret` |

## Troubleshooting

### Services Won't Start

```bash
# Check port usage
lsof -ti:8080
lsof -ti:8081
lsof -ti:5432

# Kill processes
kill -9 $(lsof -ti:8080)

# Or use different ports in .env
```

### Database Connection Error

```bash
# Check database container
docker ps | grep postgres

# View logs
docker logs app-db-1

# Restart
./area.sh restart
```

### Build Errors

```bash
cd app/server-express
rm -rf dist/ node_modules/
npm install
npm run build
```

### Tests Failing

```bash
# Ensure database running
./area.sh start --back

# Run tests
./area.sh test
```

### Execution Engine Not Running

Check logs for:
```
Area Core started
Checking active applets
```

If missing:
1. Verify database connection
2. Run `npm run sync-db`
3. Restart: `./area.sh restart`

### Hot Reload Not Working

**Backend:**
```bash
cd app/server-express
rm -rf dist/
npm run build
```

**Frontend:**
```bash
./area.sh stop
./area.sh start
```

## Production Deployment

For production:

1. Use environment-specific `.env` with proper secrets
2. Set `NODE_ENV=production`
3. Use process manager (PM2, systemd)
4. Enable proper logging (Winston, Pino)
5. Monitor `/ping` endpoint
6. Configure proper SMTP (not MailHog)
7. Regular database backups
8. Use SSL/TLS

**PM2 example:**

```bash
cd app/server-express
npm run build
pm2 start dist/index.js --name area-backend
pm2 logs area-backend
```

## Next Steps

- [API Reference](api-reference.md) - Test API endpoints
- [Architecture](architecture.md) - Understand system design
- [Developer Docs](../developer/README.md) - Create custom integrations

**Need help?** Run `./area.sh --help`
