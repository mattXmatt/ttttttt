# Area Platform

Automation platform enabling users to create workflows (applets) connecting third-party services. Supports 30+ service integrations with OAuth 2.0 authentication across mobile, web, and API interfaces.

## Overview

Area is an IFTTT-like automation platform consisting of three components:
- **Mobile App**: Flutter cross-platform application (Android/iOS)
- **Web Client**: React-based web interface
- **Backend Server**: Express.js API with PostgreSQL database

**Key Features**:
- 30+ service integrations (Discord, GitHub, Spotify, Twitch, Google, Microsoft, etc.)
- OAuth 2.0 authentication with 13+ providers
- Trigger-action workflow system
- Webhook and polling-based execution
- Real-time applet execution engine
- Cross-platform session management

## Quick Start

### Prerequisites

- Docker & Docker Compose
- (Optional) Node.js 20+ for local development
- (Optional) Flutter 3.5.3+ for mobile development

### Environment Configuration

Create `.env.prod` in `app/` directory (see `app/server-express/docs/.env.example` for reference):

```bash
# Database
DATABASE_URL="postgresql://user:password@db:5432/area"

# JWT
JWT_SECRET="your-secure-secret"

# OAuth Providers (configure as needed)
GITHUB_CLIENT_ID="..."
GITHUB_CLIENT_SECRET="..."
GOOGLE_CLIENT_ID="..."
GOOGLE_CLIENT_SECRET="..."
```

### Start Services

```bash
cd app
docker compose up -d          # Start all services in background
docker compose up             # Start and follow logs
```

Access:
- **Backend API**: http://localhost:8080
- **Web Client**: http://localhost:8081
- **Database**: PostgreSQL on localhost:5432

## Docker Commands

### Service Management

```bash
cd app
docker compose up -d          # Start services in background
docker compose up             # Start and follow logs
docker compose down           # Stop all services
docker compose restart        # Restart all services
docker compose logs -f        # Follow logs
```

### Build Mobile APK

```bash
cd app
./build-apk.sh                # Build and optionally install APK
```

Output: `./app/build/app-release.apk`

### Cleanup

```bash
cd app
docker compose down -v        # Stop and remove volumes (resets database)
docker compose down --rmi all # Remove all images
```

## Project Structure

```
Area/
├── app/
│   ├── server-express/          # Express.js backend
│   ├── ClientWeb/               # React web client
│   ├── MobilApp/area_mobile/    # Flutter mobile app
│   ├── docker-compose.yml       # Docker orchestration
│   ├── build-apk.sh             # APK build script
│   └── .env.prod                # Environment configuration
├── DOCUMENTATION/               # Project documentation
├── Benchmark/                   # Performance benchmarks
├── ARCHITECTURE.md              # System architecture
└── HOW-TO-CONTRIBUTE.md        # Contribution guide
```

## Technology Stack

| Component | Technology |
|-----------|------------|
| Mobile | Flutter 3.5.3, Dart, Provider |
| Web | React 19.1.1, TypeScript 5.8.3, Vite 7.1.7 |
| Backend | Express.js 4.19.2, TypeScript 5.6.3 |
| Database | PostgreSQL, Prisma ORM 6.19.2 |
| Auth | JWT + OAuth 2.0 |

## Development Setup

### Local Development (without Docker)

**Backend**:
```bash
cd app/server-express
npm install
cp docs/.env.example .env
npx prisma migrate dev
npm run sync-db
npm run dev
```

**Web Client**:
```bash
cd app/ClientWeb
npm install
npm run dev
```

**Mobile App**:
```bash
cd app/MobilApp/area_mobile
flutter pub get
flutter run
```

### Database Access

```bash
docker exec -it app-db-1 psql -U user -d area
```

## Documentation

- **[Architecture](./ARCHITECTURE.md)**: System design and component integration
- **[Contributing](./HOW-TO-CONTRIBUTE.md)**: Development setup and workflow
- **[Mobile Architecture](./app/MobilApp/ARCHITECTURE.md)**: Flutter app details
- **[Web Architecture](./app/ClientWeb/ARCHITECTURE.md)**: React app details
- **[Backend Architecture](./app/server-express/ARCHITECTURE.md)**: Express.js details
- **[User Guide](./DOCUMENTATION/AREA%20-%20USER%20GUIDE.pdf)**: End-user documentation
- **[Technical Documentation](./DOCUMENTATION/DOCUMENTATION%20TECHNIQUE%20AREA.pdf)**: Technical specifications

## Troubleshooting

### Rebuild Containers
```bash
cd app
docker compose build
docker compose up -d
```

### Reset Database
```bash
cd app
docker compose down -v
docker compose up -d
```

### Port Conflicts
```bash
cd app
docker compose down
```

### View Service Logs
```bash
cd app
docker compose logs -f
# Or specific service:
docker compose logs -f backend
docker compose logs -f web-client
```

## API Reference

Backend API documentation available at `app/server-express/docs/`:
- `.env.example`: Environment configuration template
- `developer/`: Developer guides
- `usage/`: API usage examples
