/**
 * Jest Global Setup
 * Runs once before all tests to set up the test database
 */

import { exec } from 'child_process';
import { promisify } from 'util';

const execAsync = promisify(exec);

async function globalSetup() {
  console.log('Setting up test database...');

  try {
    // Create test database and user if they don't exist
    const createDbScript = `
      docker exec app-db-1 psql -U user -d postgres -c "
        DO \\$\\$
        BEGIN
          IF NOT EXISTS (SELECT FROM pg_catalog.pg_roles WHERE rolname = 'test') THEN
            CREATE USER test WITH PASSWORD 'test';
          END IF;
        END
        \\$\\$;
      " 2>/dev/null || true;

      docker exec app-db-1 psql -U user -d postgres -c "
        SELECT 'CREATE DATABASE test OWNER test'
        WHERE NOT EXISTS (SELECT FROM pg_database WHERE datname = 'test')\\gexec
      " 2>/dev/null || true;

      docker exec app-db-1 psql -U user -d postgres -c "
        GRANT ALL PRIVILEGES ON DATABASE test TO test;
      " 2>/dev/null || true;
    `;

    await execAsync(createDbScript);
    console.log('[x] Test database and user created');

    // Run Prisma migrations on test database
    process.env.DATABASE_URL = 'postgresql://test:test@localhost:5432/test';

    const { stdout, stderr } = await execAsync(
      'npx prisma migrate deploy',
      { cwd: __dirname + '/..' }
    );

    if (stderr && !stderr.includes('already been applied')) {
      console.error('Prisma migration stderr:', stderr);
    }

    console.log('[x] Database migrations applied');
    console.log('[x] Test database ready\n');
  } catch (error) {
    console.error('Failed to set up test database:', error);
    throw error;
  }
}

export default globalSetup;
