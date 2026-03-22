# Contributing to Area Platform

This guide covers contributing to the Area automation platform, which consists of three components: Mobile App (Flutter), Web Client (React), and Backend Server (Express.js).

## Prerequisites

**All Components**:
- Node.js 20.x+
- npm 10.x+
- Git
- Docker (recommended)

**Mobile Development**:
- Flutter SDK 3.5.3+
- Android Studio / Xcode
- Android SDK & NDK 27.0.12077973

**Backend Development**:
- PostgreSQL 14.x+

## Quick Start

**Clone repository**:
```bash
git clone <repository-url>
cd Area
```

**Docker setup** (recommended):
```bash
docker-compose up -d

# Access:
# Backend: http://localhost:8080
# Web Client: http://localhost:8081
# PostgreSQL: localhost:5432
```

**Component-specific setup**:
- [Mobile App](./app/MobilApp/HOW-TO-CONTRIBUTE.md)
- [Web Client](./app/ClientWeb/HOW-TO-CONTRIBUTE.md)
- [Backend Server](./app/server-express/HOW-TO-CONTRIBUTE.md)

## Project Structure

```
Area/
├── app/
│   ├── MobilApp/area_mobile/       # Flutter mobile app
│   │   ├── lib/                    # Dart source
│   │   ├── android/                # Android platform
│   │   ├── ios/                    # iOS platform
│   │   └── pubspec.yaml
│   │
│   ├── ClientWeb/                  # React web client
│   │   ├── src/                    # TypeScript source
│   │   ├── public/                 # Static assets
│   │   ├── package.json
│   │   └── vite.config.ts
│   │
│   └── server-express/             # Express.js backend
│       ├── src/                    # TypeScript source
│       ├── prisma/                 # Database schema
│       ├── tests/
│       └── package.json
│
├── docker-compose.yml
├── ARCHITECTURE.md
└── HOW-TO-CONTRIBUTE.md
```

## Development Workflow

### 1. Create Feature Branch

```bash
git checkout -b feature/feature-name
# or
git checkout -b fix/bug-description
```

Branch prefixes:
- `feature/` - New features
- `fix/` - Bug fixes
- `refactor/` - Code refactoring
- `docs/` - Documentation
- `test/` - Tests

### 2. Development

Follow component-specific coding standards:
- [Mobile Standards](./app/MobilApp/HOW-TO-CONTRIBUTE.md)
- [Web Standards](./app/ClientWeb/HOW-TO-CONTRIBUTE.md)
- [Backend Standards](./app/server-express/HOW-TO-CONTRIBUTE.md)

### 3. Testing

```bash
# Backend
cd app/server-express && npm test

# Web (when implemented)
cd app/ClientWeb && npm test

# Mobile
cd app/MobilApp/area_mobile && flutter test
```

### 4. Commit

Use conventional commit format:

```bash
git commit -m "feat(mobile): add dark mode toggle"
git commit -m "fix(backend): resolve OAuth token refresh"
git commit -m "docs: update API documentation"
```

Format: `<type>(<scope>): <description>`

**Types**: `feat`, `fix`, `docs`, `style`, `refactor`, `test`, `chore`

**Scopes**: `mobile`, `web`, `backend`, `api`, `db`

### 5. Push and Create PR

```bash
git push origin feature/feature-name
```

Include in PR:
- Clear title and description
- Testing performed
- Screenshots (UI changes)
- Related issues

## Contributing Guidelines

### Code Quality

**TypeScript/JavaScript**:
- Use TypeScript for type safety
- Avoid `any` type
- Use async/await
- Handle errors gracefully
- Follow ESLint rules

**Dart/Flutter**:
- Follow [Dart style guide](https://dart.dev/guides/language/effective-dart/style)
- Use const constructors
- Keep widgets composable
- Run `flutter analyze`

### Pull Request Guidelines

**Do**:
- Keep PRs focused on single issue
- Write descriptive commits
- Add tests for new features
- Update documentation
- Run linters before submitting

**Don't**:
- Submit multiple unrelated changes
- Include generated files
- Break existing functionality
- Submit untested code

## Common Tasks

### Add Service Integration

Full-stack task involving all components.

**1. Backend - Service Configuration**:

```bash
cd app/server-express
mkdir -p src/config/providers/provider_name/service_name
```

Create `service.json`:
```json
{
  "name": "service_name",
  "displayName": "Service Name",
  "providerId": "provider_name",
  "isWebhook": false
}
```

**2. Backend - Executors**:

Create action (`actions/action_name.ts`):
```typescript
export default async function execute(connection, configuration, context) {
  return { success: true, data: {...} };
}
```

Create trigger (`triggers/trigger_name.ts`):
```typescript
export default async function execute(connection, configuration, context, state) {
  return { triggered: true, data: {...}, state: {...} };
}
```

**3. Backend - Database**:

Add to `prisma/sql/2-services.sql`:
```sql
INSERT INTO "Service" (id, name, "displayName", "providerId")
VALUES ('service_id', 'service_name', 'Service Name', 'provider_id')
ON CONFLICT (name) DO UPDATE SET ...;
```

Add to `prisma/sql/3-events.sql`:
```sql
INSERT INTO "Event" (id, name, type, "serviceId", ...)
VALUES ('event_id', 'event_name', 'TRIGGER', 'service_id', ...)
ON CONFLICT (name, "serviceId") DO UPDATE SET ...;
```

Run sync:
```bash
npm run sync-db
```

**4. Frontend - Icons**:

Add service logo:
- `app/ClientWeb/public/images/white_icon/service_name.svg`
- `app/MobilApp/area_mobile/lib/images/white_icon/service_name.svg`

**5. Frontend - Service Definition**:

Web (`src/utils/services.tsx`):
```typescript
{
  name: 'service_name',
  displayName: 'Service Name',
  color: '#FF5733',
  logo: '/images/white_icon/service_name.svg'
}
```

**6. Test End-to-End**:
1. Connect service via OAuth
2. Create applet using service
3. Test trigger execution
4. Test action execution
5. Verify on web and mobile

### Add OAuth Provider

**1. Register OAuth Application**:
- Set callback URL: `https://your-domain.com/auth/provider_name/callback`
- Note client ID and secret

**2. Backend Configuration**:

Create `provider.json`:
```json
{
  "name": "provider_name",
  "displayName": "Provider Name",
  "requiresOAuth": true,
  "authorizationUrl": "https://provider.com/oauth/authorize",
  "tokenUrl": "https://provider.com/oauth/token",
  "userInfoUrl": "https://provider.com/api/user",
  "defaultScope": ["read", "write"]
}
```

Create `oauth-userinfo-normalizer.ts`:
```typescript
export async function normalizeUserInfo(userInfo: any) {
  return {
    providerUserId: userInfo.id,
    email: userInfo.email,
    firstName: userInfo.first_name,
    lastName: userInfo.last_name
  };
}
```

**3. Environment Configuration**:

Add to `.env`:
```env
PROVIDER_NAME_CLIENT_ID="your-client-id"
PROVIDER_NAME_CLIENT_SECRET="your-client-secret"
```

**4. Database**:

Add to `prisma/sql/1-providers.sql` and run `npm run sync-db`

**5. Test**:

Test OAuth flow on web and mobile platforms.

### Database Schema Changes

**1. Edit Prisma Schema**:

```prisma
// prisma/schema.prisma
model NewModel {
  id        String   @id @default(cuid())
  field     String
  createdAt DateTime @default(now())
}
```

**2. Create Migration**:

```bash
cd app/server-express
npx prisma migrate dev --name add_new_model
npx prisma generate
```

**3. Update Code**:

Use new model in repositories and services.

## Testing

### Backend
```bash
cd app/server-express
npm test                    # All tests
npm run test:watch          # Watch mode
npm run test:coverage       # Coverage
```

### Web Client
```bash
cd app/ClientWeb
npm test
```

Recommended: React Testing Library, Vitest, Playwright

### Mobile App
```bash
cd app/MobilApp/area_mobile
flutter test
```

## Deployment

### Development
```bash
docker-compose up -d
```

### Production

**Backend**:
```bash
cd app/server-express
npm run build
npm start
```

**Web Client**:
```bash
cd app/ClientWeb
npm run build
# Deploy dist/ to static hosting
```

**Mobile App**:
```bash
cd app/MobilApp/area_mobile
flutter build apk --release      # Android
flutter build appbundle          # Android bundle
flutter build ios --release      # iOS
```

## Resources

- [Architecture Documentation](./ARCHITECTURE.md)
- [Mobile Contributing Guide](./app/MobilApp/HOW-TO-CONTRIBUTE.md)
- [Web Contributing Guide](./app/ClientWeb/HOW-TO-CONTRIBUTE.md)
- [Backend Contributing Guide](./app/server-express/HOW-TO-CONTRIBUTE.md)

## Troubleshooting

See component-specific guides:
- [Mobile Troubleshooting](./app/MobilApp/HOW-TO-CONTRIBUTE.md#troubleshooting)
- [Web Troubleshooting](./app/ClientWeb/HOW-TO-CONTRIBUTE.md#troubleshooting)
- [Backend Troubleshooting](./app/server-express/HOW-TO-CONTRIBUTE.md#troubleshooting)
