import { defineConfig } from 'vitest/config'

/**
 * Integration (route) tests — boot the real Fastify app and exercise endpoints
 * with app.inject(). They need a seeded MariaDB (the dev DB is fine) and .env,
 * loaded by the setup file BEFORE any module reads config/env.
 *
 * Run: `npm run test:integration` (DB must be up + seeded).
 */
export default defineConfig({
  root: __dirname,
  test: {
    environment: 'node',
    include: ['tests/integration/**/*.test.ts'],
    setupFiles: ['tests/integration/setup.ts'],
    fileParallelism: false, // one app instance / DB connection, run serially
    testTimeout: 20_000,
    hookTimeout: 30_000,
  },
})
