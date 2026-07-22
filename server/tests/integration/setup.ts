/**
 * Integration-test setup — runs BEFORE any test module is imported, so the
 * environment is populated before config/env.ts is evaluated (it process.exits
 * on missing vars). vitest evaluates setupFiles ahead of the test file's own
 * (hoisted) imports, which is exactly what we need here.
 */
import { existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const envPath = fileURLToPath(new URL('../../.env', import.meta.url))
if (!process.env.DATABASE_URL && existsSync(envPath)) {
  process.loadEnvFile(envPath)
}
