import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { defineConfig } from 'vitest/config';

const rootDir = path.dirname(fileURLToPath(import.meta.url));

/**
 * Real-DB integration tests — separate from the mocked unit suite.
 * Uses prisma/test.db only (never the dev database).
 */
export default defineConfig({
  test: {
    name: 'integration',
    environment: 'node',
    globals: false,
    env: {
      DATABASE_URL: 'file:./prisma/test.db',
      JWT_SECRET: 'integration-test-secret-16+',
    },
    globalSetup: ['./tests/integration/global-setup.ts'],
    setupFiles: ['./tests/integration/setup.ts'],
    include: ['tests/integration/**/*.test.ts'],
    fileParallelism: false,
    pool: 'forks',
    maxWorkers: 1,
  },
  resolve: {
    alias: {
      '@': path.resolve(rootDir, '.'),
    },
  },
});
