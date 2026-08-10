import { defineConfig } from 'vitest/config'

// Frontend unit tests only. The server has its own vitest project under
// server/ with its own env bootstrap and database fixtures — running both from
// the root would load server/src/config/env.ts without a .env and fail on
// import rather than on any real assertion.
export default defineConfig({
  test: {
    include: ['src/**/*.test.{js,jsx}'],
  },
})
