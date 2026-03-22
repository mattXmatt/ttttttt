-- Drop the old unique index that prevents multiple service connections
-- This index was preventing users from connecting the same provider for multiple services
DROP INDEX IF EXISTS "oauth_connections_userId_provider_type_providerAccountId_key";

-- Create partial unique index for AUTH connections
-- Ensures one user can only have one AUTH connection per provider account
CREATE UNIQUE INDEX IF NOT EXISTS "oauth_connections_auth_unique"
ON "oauth_connections" ("userId", "provider", "providerAccountId")
WHERE "type" = 'AUTH';

-- Create partial unique index for SERVICE connections
-- Ensures one user can have multiple SERVICE connections per provider (one per service)
CREATE UNIQUE INDEX IF NOT EXISTS "oauth_connections_service_unique"
ON "oauth_connections" ("userId", "provider", "providerAccountId", "serviceId")
WHERE "type" = 'SERVICE' AND "serviceId" IS NOT NULL;
