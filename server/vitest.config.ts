import { defineConfig } from 'vitest/config'

// Scoped to server/ so vitest does not walk up and pick up the frontend's
// vite.config.js at the repo root (different toolchain, different deps).
export default defineConfig({
  root: __dirname,
  test: {
    environment: 'node',
    // Unit tests only (pure modules, no DB/env). Integration route tests live
    // in tests/integration and run via `npm run test:integration` (they need a
    // seeded DB + .env). Single-level glob keeps them out of the unit run.
    include: ['tests/*.test.ts'],
  },
})
