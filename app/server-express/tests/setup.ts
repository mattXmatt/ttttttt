/**
 * Jest Test Setup
 * Sets up environment variables and mocks required for tests
 */

import path from 'path';

// Set required environment variables for tests
process.env.PROJECT_ROOT = path.join(__dirname, '..', 'dist');
process.env.CONFIG_DIR = path.join(__dirname, '..', 'dist', 'config');
process.env.DATABASE_URL = 'postgresql://test:test@localhost:5432/test';
process.env.JWT_SECRET = 'test-secret-key-for-unit-tests';
process.env.JWT_EXPIRATION = '10m';
process.env.APP_URL = 'http://localhost:8080';

// Mock email configuration
process.env.EMAIL_HOST = 'localhost';
process.env.EMAIL_PORT = '1025';
process.env.EMAIL_SECURE = 'false';
process.env.EMAIL_FROM = 'test@example.com';
