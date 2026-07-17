import { defineConfig } from 'vitest/config'

// Scoped to server/ so vitest does not walk up and pick up the frontend's
// vite.config.js at the repo root (different toolchain, different deps).
export default defineConfig({
  root: __dirname,
  test: {
    environment: 'node',
    include: ['tests/**/*.test.ts'],
  },
})
