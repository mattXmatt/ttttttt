# Server-Express Contribution Guide

## Prerequisites

- Node.js 20.x+
- npm 10.x+
- PostgreSQL 14.x+
- Git

## Setup

```bash
git clone <repository-url>
cd Area/app/server-express
npm install
```

### Database

**Local PostgreSQL**:
```bash
createdb area_development
```

**Docker PostgreSQL**:
```bash
docker run --name area-postgres \
  -e POSTGRES_DB=area_development \
  -e POSTGRES_PASSWORD=password \
  -p 5432:5432 \
  -d postgres:14
```

### Environment Configuration

Create `.env`:
```env
DATABASE_URL="postgresql://postgres:password@localhost:5432/area_development"
PORT=8080
NODE_ENV=development
JWT_SECRET="your-secret-key"
APP_URL="http://localhost:8080"
FRONTEND_URL="http://localhost:8081"
BCRYPT_ROUNDS=8

# OAuth credentials
GITHUB_CLIENT_ID="your-id"
GITHUB_CLIENT_SECRET="your-secret"
GOOGLE_CLIENT_ID="your-id"
GOOGLE_CLIENT_SECRET="your-secret"
# Add other providers...
```

### Initialize Database

```bash
npx prisma migrate dev
npm run sync-db
```

### Run

```bash
npm run dev    # Development server with hot reload
```

## Development Workflow

```bash
git checkout -b feature/feature-name
# Make changes
npm test
npx tsc --noEmit
git commit -m "feat: description"
git push origin feature/feature-name
```

Commit prefixes: `feat`, `fix`, `refactor`, `docs`, `style`, `test`, `chore`

## Module Structure

Each domain module follows this pattern:

```
module_name/
├── module_name.routes.ts       # Express router
├── module_name.controller.ts   # HTTP handlers
├── module_name.service.ts      # Business logic
├── module_name.repository.ts   # Database access
└── module_name.interface.ts    # TypeScript interfaces
```

**Example** (`mymodule/`):

```typescript
// mymodule.interface.ts
export interface MyModule {
  id: string;
  name: string;
}

// mymodule.repository.ts
import { prisma } from '../config/prisma';

export class MyModuleRepository {
  async create(data) {
    return await prisma.myModule.create({ data });
  }
}

// mymodule.service.ts
import { MyModuleRepository } from './mymodule.repository';

export class MyModuleService {
  private repository = new MyModuleRepository();

  async createMyModule(data) {
    try {
      const module = await this.repository.create(data);
      return { success: true, result: module };
    } catch (error) {
      return { success: false, message: 'Creation failed' };
    }
  }
}

// mymodule.controller.ts
import { Request, Response } from 'express';
import { MyModuleService } from './mymodule.service';

export class MyModuleController {
  private service = new MyModuleService();

  create = async (req: Request, res: Response) => {
    const result = await this.service.createMyModule(req.body);
    const status = result.success ? 201 : 400;
    return res.status(status).json(result);
  };
}

// mymodule.routes.ts
import { Router } from 'express';
import { MyModuleController } from './mymodule.controller';
import { authMiddleware } from '../middleware/auth.middleware';

const router = Router();
const controller = new MyModuleController();

router.post('/mymodule/create', authMiddleware, controller.create);

export { router as MyModuleRouter };
```

Register in `src/index.ts`:
```typescript
import { MyModuleRouter } from './mymodule/mymodule.routes';
app.use(MyModuleRouter);
```

## Database Management

### Schema Changes

Edit `prisma/schema.prisma`:
```prisma
model NewModel {
  id        String   @id @default(cuid())
  name      String   @unique
  createdAt DateTime @default(now())
}
```

Create migration:
```bash
npx prisma migrate dev --name add_new_model
npx prisma generate
```

### Common Prisma Patterns

```typescript
// Find unique
const user = await prisma.user.findUnique({ where: { id } });

// Find many with filter
const applets = await prisma.applet.findMany({
  where: { userId, isActive: true },
  include: { appletSteps: true }
});

// Create
const applet = await prisma.applet.create({ data: { name, userId } });

// Update
await prisma.applet.update({ where: { id }, data: { isActive: false } });

// Delete
await prisma.applet.delete({ where: { id } });

// Transaction
await prisma.$transaction([
  prisma.applet.create({ data: appletData }),
  prisma.appletStep.createMany({ data: stepsData })
]);
```

## Adding Features

### Add OAuth Provider

1. Create provider directory:
```bash
mkdir -p src/config/providers/new_provider
```

2. Create `provider.json`:
```json
{
  "name": "new_provider",
  "displayName": "New Provider",
  "requiresOAuth": true,
  "authorizationUrl": "https://provider.com/oauth/authorize",
  "tokenUrl": "https://provider.com/oauth/token",
  "userInfoUrl": "https://provider.com/api/user",
  "defaultScope": ["read", "write"]
}
```

3. Create `oauth-userinfo-normalizer.ts`:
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

4. Add to `prisma/sql/1-providers.sql` and run `npm run sync-db`

5. Add environment variables:
```env
NEW_PROVIDER_CLIENT_ID="your-id"
NEW_PROVIDER_CLIENT_SECRET="your-secret"
```

### Add Service

1. Create service directory:
```bash
mkdir -p src/config/providers/provider_name/service_name/{actions,triggers}
```

2. Create `service.json`:
```json
{
  "name": "service_name",
  "displayName": "Service Name",
  "providerId": "provider_name",
  "isWebhook": false
}
```

3. Create action executor (`actions/send_message.ts`):
```typescript
export default async function execute(connection, configuration, context) {
  const response = await fetch('https://api.service.com/action', {
    method: 'POST',
    headers: { 'Authorization': `Bearer ${connection.accessToken}` },
    body: JSON.stringify(configuration)
  });

  return { success: response.ok, data: await response.json() };
}
```

4. Create trigger executor (`triggers/new_item.ts`):
```typescript
export default async function execute(connection, configuration, context, state) {
  const response = await fetch('https://api.service.com/items', {
    headers: { 'Authorization': `Bearer ${connection.accessToken}` }
  });

  const items = await response.json();
  const newItems = items.filter(item => !state?.lastId || item.id > state.lastId);

  if (newItems.length === 0) return { triggered: false };

  return {
    triggered: true,
    data: newItems[0],
    state: { lastId: newItems[0].id }
  };
}
```

5. Add to `prisma/sql/2-services.sql` and `3-events.sql`, run `npm run sync-db`

## Testing

```bash
npm test                    # Run all tests
npm run test:watch          # Watch mode
npm run test:coverage       # With coverage
```

Test example:
```typescript
import { AppletService } from './applet.service';

describe('AppletService', () => {
  let service: AppletService;

  beforeEach(() => {
    service = new AppletService();
  });

  it('should create applet', async () => {
    const result = await service.createApplet({
      name: 'Test',
      userId: 'user123',
      steps: []
    });

    expect(result.success).toBe(true);
  });
});
```

## Building

**Development**:
```bash
npm run dev
```

**Production**:
```bash
npm run build    # Output to dist/
npm start        # Run built code
```

**Docker**:
```bash
docker build -t area-server .
docker run -p 8080:8080 -e DATABASE_URL="..." area-server
```

## Common Tasks

### Reset Database
```bash
npx prisma migrate reset
npm run sync-db
```

### View Database
```bash
npx prisma studio
```

### Debug
Create `.vscode/launch.json`:
```json
{
  "version": "0.2.0",
  "configurations": [{
    "type": "node",
    "request": "launch",
    "name": "Debug Server",
    "runtimeExecutable": "npm",
    "runtimeArgs": ["run", "dev"],
    "console": "integratedTerminal"
  }]
}
```

## Troubleshooting

**Database connection**:
```bash
pg_isready
psql -U postgres -d area_development
```

**Migration errors**:
```bash
npx prisma migrate reset
npx prisma migrate dev
```

**Port in use**:
```bash
lsof -ti:8080 | xargs kill -9
```

## Resources

- [Express.js Documentation](https://expressjs.com/)
- [TypeScript Handbook](https://www.typescriptlang.org/docs/)
- [Prisma Documentation](https://www.prisma.io/docs)
- [PostgreSQL Documentation](https://www.postgresql.org/docs/)
