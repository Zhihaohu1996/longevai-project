import process from 'node:process'
import { defineConfig } from '@playwright/test'

/**
 * E2E config. Drives the REAL app: Vite (:5173) proxying the API (:3001) over a
 * seeded MariaDB — all three must already be running (`npm run dev` here, and in
 * server/: the tsx dev server + `npm run db:seed`). Uses the system Chrome
 * channel, so no Playwright browser download is needed.
 *
 * Serial + single worker on purpose: the tests share one demo DB and a couple
 * mutate (prescribe → discontinue), so parallel runs would race.
 *
 * A CI job would add a `webServer` block that boots + seeds the stack first.
 */
export default defineConfig({
  testDir: './e2e',
  timeout: 30_000,
  expect: { timeout: 10_000 },
  fullyParallel: false,
  workers: 1,
  forbidOnly: !!process.env.CI,
  reporter: [['list']],
  use: {
    baseURL: 'http://localhost:5173',
    channel: 'chrome',
    headless: true,
    actionTimeout: 10_000,
    trace: 'retain-on-failure',
  },
})
