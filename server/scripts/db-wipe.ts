/**
 * db:wipe — truncate every table.
 *
 * This is the script that makes "erase the mock data and prove the DB is real"
 * a one-liner. It is also the single most dangerous script in the repo, so it
 * is guarded four ways and every guard must pass:
 *
 *   1. NODE_ENV must not be production.
 *   2. No real (isSynthetic=false) resident may exist — if real PHI is in
 *      there, we stop, no matter what else you passed.
 *   3. ALLOW_REAL_PHI must be false.
 *   4. You must pass --yes explicitly.
 *
 * Usage: npm run db:wipe -- --yes
 */
import { existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { PrismaClient } from '@prisma/client'

// Load .env when run directly. Must precede PrismaClient construction.
const envPath = fileURLToPath(new URL('../.env', import.meta.url))
if (!process.env.DATABASE_URL && existsSync(envPath)) process.loadEnvFile(envPath)

const prisma = new PrismaClient()

// Order matters only for readability — FK checks are disabled during the wipe.
const TABLES = [
  'audit_logs',
  'ai_spend',
  'alerts',
  'incidents',
  'assessments',
  'notes',
  'care_milestones',
  'care_cycles',
  'sessions',
  'family_messages',
  'visit_requests',
  'media_assets',
  'menu_entries',
  'dietary_restrictions',
  'dishes',
  'inventory_items',
  'finance_entries',
  'budgets',
  'finance_periods',
  'medications',
  'meal_adherence',
  'consents',
  'vital_signs',
  'resident_access',
  'refresh_tokens',
  'residents',
  'users',
  'organizations',
  'fixed_inputs',
] as const

async function main(): Promise<void> {
  const confirmed = process.argv.includes('--yes')

  if (process.env.NODE_ENV === 'production') {
    console.error('REFUSING: db:wipe must never run against production.')
    process.exit(1)
  }

  if (process.env.ALLOW_REAL_PHI === 'true') {
    console.error('REFUSING: ALLOW_REAL_PHI=true — this database may hold real resident data.')
    process.exit(1)
  }

  if (!confirmed) {
    console.error('REFUSING: pass --yes to confirm.  npm run db:wipe -- --yes')
    process.exit(1)
  }

  // The guard that actually matters: never destroy a real clinical record,
  // even by accident, even in a "dev" env someone pointed at the wrong DB.
  const realResidents = await prisma.resident.count({ where: { isSynthetic: false } })
  if (realResidents > 0) {
    console.error(
      `REFUSING: found ${realResidents} resident(s) with isSynthetic=false. ` +
        'This database contains real patient data. Wipe aborted.',
    )
    process.exit(1)
  }

  const url = process.env.DATABASE_URL ?? ''
  const target = url.replace(/\/\/[^@]*@/, '//***@') // never print credentials
  console.log(`Wiping: ${target}`)

  await prisma.$executeRawUnsafe('SET FOREIGN_KEY_CHECKS = 0')
  for (const table of TABLES) {
    await prisma.$executeRawUnsafe(`TRUNCATE TABLE \`${table}\``)
    console.log(`  truncated ${table}`)
  }
  await prisma.$executeRawUnsafe('SET FOREIGN_KEY_CHECKS = 1')

  console.log('\nDatabase wiped. Every migrated screen must now render a real')
  console.log('empty state — if you still see data, that screen is reading mock.\n')
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(() => void prisma.$disconnect())
