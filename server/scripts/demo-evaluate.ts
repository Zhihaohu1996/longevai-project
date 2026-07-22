/**
 * demo-evaluate — the last step of `npm run demo:reset`.
 *
 * After wipe+seed the DB holds the canonical data but ZERO alerts (alerts are
 * engine-raised, never seeded). This runs the conflict engine over every
 * resident as the seeded nurse — recreating the canonical demo baseline
 * (Miguel CRITICAL metformin+low-intake, Elena WARNING low glucose) — and
 * empties the mail outbox so delivery history starts clean.
 *
 * Direct service call (no HTTP): reuses evaluateAndPersistAlerts, so the
 * demo baseline can never drift from what the real write-paths produce.
 */
import { existsSync, rmSync, mkdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

// Load .env BEFORE importing anything that reads config/env at module scope.
const envPath = fileURLToPath(new URL('../.env', import.meta.url))
if (!process.env.DATABASE_URL && existsSync(envPath)) process.loadEnvFile(envPath)

const { PrismaClient, Role } = await import('@prisma/client')
const { evaluateAndPersistAlerts } = await import('../src/modules/alerts/service.js')
const { env } = await import('../src/config/env.js')

const prisma = new PrismaClient()

const nurse = await prisma.user.findFirst({ where: { role: Role.NURSE }, select: { id: true, orgId: true } })
if (!nurse) {
  console.error('No seeded nurse found — run db:seed first.')
  process.exit(1)
}

const residents = await prisma.resident.findMany({
  where: { orgId: nurse.orgId, dischargedAt: null },
  select: { id: true, firstName: true, lastName: true },
})

let raised = 0
for (const r of residents) {
  const { created } = await evaluateAndPersistAlerts({
    orgId: nurse.orgId,
    residentId: r.id,
    actorUserId: nurse.id,
    actorRole: Role.NURSE,
  })
  raised += created.length
  if (created.length > 0) {
    console.log(`  ${r.firstName} ${r.lastName}: ${created.map((a) => `${a.ruleCode} [${a.severity}]`).join(', ')}`)
  }
}

// Fresh outbox: the demo's "send to family" flow starts with no history.
const outbox = fileURLToPath(new URL(`../${env.OUTBOX_DIR.replace(/^\.\//, '')}/`, import.meta.url))
rmSync(outbox, { recursive: true, force: true })
mkdirSync(outbox, { recursive: true })

const active = await prisma.alert.count({ where: { orgId: nurse.orgId, status: 'OPEN' } })
console.log(`\nDemo baseline ready: ${residents.length} residents, ${active} open alerts (${raised} raised now), outbox empty.`)
await prisma.$disconnect()
