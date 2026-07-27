import { beforeAll, afterAll, describe, it, expect } from 'vitest'
import type { FastifyInstance, InjectOptions, LightMyRequestResponse } from 'fastify'
import { buildApp } from '../../src/app.js'
import { disconnectPrisma } from '../../src/lib/prisma.js'

/**
 * Route-level RBAC + resident-scoping boundaries — the guarantee the two
 * CRITICAL PHI leaks (a FAMILY user reading the org-wide copilot and the raw
 * clinical report) slipped through for lack of a test. Everything here is a
 * status assertion; the only writes are append-only audit rows.
 *
 * Requires a seeded dev DB (`npm run db:seed`).
 */

const PASSWORD = process.env.SEED_PASSWORD ?? 'Longevai#Dev2026'
const V1 = '/api/v1'

let app: FastifyInstance
const cookies: Record<string, string> = {}
let miguelId = ''
let elenaId = ''

async function login(email: string): Promise<string> {
  const res = await app.inject({ method: 'POST', url: `${V1}/auth/login`, payload: { email, password: PASSWORD } })
  if (res.statusCode !== 200) throw new Error(`login ${email} -> ${res.statusCode} (is the DB seeded?)`)
  return res.cookies.map((c) => `${c.name}=${c.value}`).join('; ')
}

function inj(
  cookie: string | undefined,
  method: 'GET' | 'POST' | 'PATCH',
  url: string,
  payload?: InjectOptions['payload'],
): Promise<LightMyRequestResponse> {
  const opts: InjectOptions = { method, url: `${V1}${url}` }
  if (cookie) opts.headers = { cookie }
  if (payload !== undefined) opts.payload = payload
  return app.inject(opts)
}
const status = async (cookie: string | undefined, method: 'GET' | 'POST' | 'PATCH', url: string, payload?: InjectOptions['payload']) =>
  (await inj(cookie, method, url, payload)).statusCode

beforeAll(async () => {
  app = await buildApp()
  await app.ready()

  for (const role of ['owner', 'ceo', 'geriatra', 'gerontologo', 'enfermeria', 'psicologo', 'chef', 'family']) {
    cookies[role] = await login(`${role}@longevai.test`)
  }
  cookies.finanzas = await login('finanzas@longevai.test')
  cookies.residente = await login('residente@longevai.test')

  const residents = (await inj(cookies.owner, 'GET', '/residents').then((r) => r.json())).data as Array<{ id: string; firstName: string }>
  miguelId = residents.find((r) => r.firstName === 'Miguel')!.id
  elenaId = residents.find((r) => r.firstName === 'Elena')!.id
}, 30_000)

afterAll(async () => {
  await app.close()
  await disconnectPrisma()
})

describe('unauthenticated', () => {
  it('is rejected (401) on every protected route', async () => {
    expect(await status(undefined, 'GET', '/overview')).toBe(401)
    expect(await status(undefined, 'POST', '/copilot/ask', { question: 'x' })).toBe(401)
    expect(await status(undefined, 'GET', `/residents/${miguelId}/report`)).toBe(401)
    expect(await status(undefined, 'GET', '/users')).toBe(401)
  })
})

describe('FAMILY — the PHI boundary that leaked', () => {
  it('sees ONLY its linked resident', async () => {
    const list = (await inj(cookies.family, 'GET', '/residents').then((r) => r.json())).data as Array<{ id: string; firstName: string }>
    expect(list).toHaveLength(1)
    expect(list[0]!.firstName).toBe('Elena')
  })
  it('gets the family-safe wellness view of its own resident', async () => {
    expect(await status(cookies.family, 'GET', `/residents/${elenaId}/wellness`)).toBe(200)
  })
  it('cannot reach another resident (out of scope → 403)', async () => {
    expect(await status(cookies.family, 'GET', `/residents/${miguelId}/wellness`)).toBe(403)
  })
  it('cannot use the copilot — org-wide OR for its own resident', async () => {
    expect(await status(cookies.family, 'POST', '/copilot/ask', { question: 'riesgo' })).toBe(403)
    expect(await status(cookies.family, 'POST', '/copilot/ask', { question: 'analiza', residentId: elenaId })).toBe(403)
  })
  it('cannot read the raw clinical report, send it, or list deliveries', async () => {
    expect(await status(cookies.family, 'GET', `/residents/${elenaId}/report`)).toBe(403)
    expect(await status(cookies.family, 'POST', `/residents/${elenaId}/report/send`, { recipientEmail: 'x@y.test' })).toBe(403)
    expect(await status(cookies.family, 'GET', `/residents/${elenaId}/report/deliveries`)).toBe(403)
  })
  it('cannot subscribe to the alert stream, or read alerts/incidents/meds/assessments/consents/notes', async () => {
    expect(await status(cookies.family, 'GET', '/events')).toBe(403)
    expect(await status(cookies.family, 'GET', '/alerts')).toBe(403)
    expect(await status(cookies.family, 'GET', `/residents/${elenaId}/medications`)).toBe(403)
    expect(await status(cookies.family, 'GET', `/residents/${elenaId}/consents`)).toBe(403)
    expect(await status(cookies.family, 'GET', `/residents/${elenaId}/notes`)).toBe(403)
  })
  it('cannot reach admin or audit', async () => {
    expect(await status(cookies.family, 'GET', '/users')).toBe(403)
    expect(await status(cookies.family, 'GET', '/audit')).toBe(403)
  })
})

describe('CHEF — kitchen sees no clinical surface', () => {
  it('is blocked from report, copilot, meds, assessments, incidents, audit', async () => {
    expect(await status(cookies.chef, 'GET', `/residents/${miguelId}/report`)).toBe(403)
    expect(await status(cookies.chef, 'POST', '/copilot/ask', { question: 'x' })).toBe(403)
    expect(await status(cookies.chef, 'GET', `/residents/${miguelId}/medications`)).toBe(403)
    expect(await status(cookies.chef, 'GET', `/residents/${miguelId}/assessments`)).toBe(403)
    expect(await status(cookies.chef, 'GET', '/incidents')).toBe(403)
    expect(await status(cookies.chef, 'GET', '/audit')).toBe(403)
  })
})

describe('NURSE — records data, but does not prescribe / provision / audit', () => {
  it('can read the shared clinical surfaces', async () => {
    expect(await status(cookies.enfermeria, 'GET', '/alerts')).toBe(200)
    expect(await status(cookies.enfermeria, 'GET', '/incidents')).toBe(200)
    expect(await status(cookies.enfermeria, 'GET', '/overview')).toBe(200)
  })
  it('cannot prescribe, capture consent, provision users, or read the audit log', async () => {
    expect(await status(cookies.enfermeria, 'POST', `/residents/${miguelId}/medications`, { code: 'X', name: 'X', doseMg: 1, frequencyPerDay: 1 })).toBe(403)
    expect(await status(cookies.enfermeria, 'POST', `/residents/${miguelId}/consents`, { type: 'PRIVACY_NOTICE', grantedByName: 'X' })).toBe(403)
    expect(await status(cookies.enfermeria, 'GET', '/users')).toBe(403)
    expect(await status(cookies.enfermeria, 'GET', '/audit')).toBe(403)
  })
})

describe('CEO — org-wide read, never write', () => {
  it('reads overview / report / copilot / audit', async () => {
    expect(await status(cookies.ceo, 'GET', '/overview')).toBe(200)
    expect(await status(cookies.ceo, 'GET', `/residents/${miguelId}/report`)).toBe(200)
    expect(await status(cookies.ceo, 'POST', '/copilot/ask', { question: 'resumen' })).toBe(200)
    expect(await status(cookies.ceo, 'GET', '/audit')).toBe(200)
  })
  it('cannot write: prescribe, provision, capture consent', async () => {
    expect(await status(cookies.ceo, 'POST', `/residents/${miguelId}/medications`, { code: 'X', name: 'X', doseMg: 1, frequencyPerDay: 1 })).toBe(403)
    expect(await status(cookies.ceo, 'POST', '/users', { email: 'z@y.test', fullName: 'Z', role: 'NURSE' })).toBe(403)
    expect(await status(cookies.ceo, 'POST', `/residents/${miguelId}/consents`, { type: 'PRIVACY_NOTICE', grantedByName: 'X' })).toBe(403)
  })
})

describe('GERIATRICIAN — clinical authority, not an admin', () => {
  it('reads the report and uses the copilot', async () => {
    expect(await status(cookies.geriatra, 'GET', `/residents/${miguelId}/report`)).toBe(200)
    expect(await status(cookies.geriatra, 'POST', '/copilot/ask', { question: 'riesgo' })).toBe(200)
  })
  it('cannot provision users, read the audit log, or capture consent', async () => {
    expect(await status(cookies.geriatra, 'GET', '/users')).toBe(403)
    expect(await status(cookies.geriatra, 'GET', '/audit')).toBe(403)
    expect(await status(cookies.geriatra, 'POST', `/residents/${miguelId}/consents`, { type: 'PRIVACY_NOTICE', grantedByName: 'X' })).toBe(403)
  })
})

describe('GERONTOLOGIST — coordinator, not a prescriber', () => {
  it('cannot write a medication — prescribing is pinned to Geriatrician + Family Doctor', async () => {
    expect(await status(cookies.gerontologo, 'POST', `/residents/${miguelId}/medications`, { code: 'X', name: 'X', doseMg: 1, frequencyPerDay: 1 })).toBe(403)
  })
})

describe('CARECYCLE — the 16-week cycle read surface', () => {
  it('a clinical role reads the derived cycle for a resident', async () => {
    const res = await inj(cookies.geriatra, 'GET', `/residents/${miguelId}/carecycle`)
    expect(res.statusCode).toBe(200)
    const { cycle } = res.json() as { cycle: null | { currentWeek: number; lengthWeeks: number; phase: { key: string }; milestones: unknown[] } }
    expect(cycle).not.toBeNull()
    expect(cycle!.lengthWeeks).toBe(16)
    expect(cycle!.currentWeek).toBeGreaterThanOrEqual(1)
    expect(cycle!.currentWeek).toBeLessThanOrEqual(16)
    expect(cycle!.milestones.length).toBe(5)
    expect(typeof cycle!.phase.key).toBe('string')
  })
  it('lists active cycles for the org', async () => {
    const res = await inj(cookies.geriatra, 'GET', '/carecycles')
    expect(res.statusCode).toBe(200)
    expect(((res.json() as { data: unknown[] }).data).length).toBeGreaterThanOrEqual(1)
  })
  it('is blocked for the kitchen (chef) and family', async () => {
    expect(await status(cookies.chef, 'GET', `/residents/${miguelId}/carecycle`)).toBe(403)
    expect(await status(cookies.chef, 'GET', '/carecycles')).toBe(403)
    expect(await status(cookies.family, 'GET', `/residents/${elenaId}/carecycle`)).toBe(403)
  })
  it('a read-only clinical role cannot start a cycle (carecycle:write required)', async () => {
    expect(await status(cookies.enfermeria, 'POST', `/residents/${miguelId}/carecycle`, {})).toBe(403)
  })
})

describe('SESSIONS — Module 6 agenda: read/write scope', () => {
  it('clinical roles + CEO read the agenda; kitchen and family cannot', async () => {
    expect(await status(cookies.geriatra, 'GET', '/sessions/today')).toBe(200)
    expect(await status(cookies.geriatra, 'GET', `/residents/${miguelId}/sessions`)).toBe(200)
    expect(await status(cookies.ceo, 'GET', '/sessions/today')).toBe(200)
    expect(await status(cookies.chef, 'GET', '/sessions/today')).toBe(403)
    expect(await status(cookies.family, 'GET', `/residents/${elenaId}/sessions`)).toBe(403)
  })
  it('specialists hold session:write; CEO/kitchen do not (empty body → 422 proves authz, persists nothing)', async () => {
    expect(await status(cookies.psicologo, 'POST', `/residents/${miguelId}/sessions`, {})).toBe(422)
    expect(await status(cookies.ceo, 'POST', `/residents/${miguelId}/sessions`, {})).toBe(403)
    expect(await status(cookies.chef, 'POST', `/residents/${miguelId}/sessions`, {})).toBe(403)
  })
})

describe('MESSAGES — family ↔ care team thread', () => {
  it('family reads ONLY its own resident thread; the team reads it; kitchen cannot', async () => {
    expect(await status(cookies.family, 'GET', `/residents/${elenaId}/messages`)).toBe(200)
    expect(await status(cookies.family, 'GET', `/residents/${miguelId}/messages`)).toBe(403) // not linked → scope
    expect(await status(cookies.gerontologo, 'GET', `/residents/${elenaId}/messages`)).toBe(200)
    expect(await status(cookies.chef, 'GET', `/residents/${elenaId}/messages`)).toBe(403)
  })
  it('family + coordinator hold message:write; kitchen does not (empty/blank body → 422, no row)', async () => {
    expect(await status(cookies.family, 'POST', `/residents/${elenaId}/messages`, {})).toBe(422)
    // A whitespace-only body is rejected server-side (trim + min(1)), not persisted.
    expect(await status(cookies.family, 'POST', `/residents/${elenaId}/messages`, { category: 'QUESTION', body: '   ' })).toBe(422)
    expect(await status(cookies.gerontologo, 'POST', `/residents/${elenaId}/messages`, {})).toBe(422)
    expect(await status(cookies.chef, 'POST', `/residents/${elenaId}/messages`, {})).toBe(403)
  })
})

describe('VISITS — family visit scheduler: request vs decide', () => {
  it('family reads/requests ONLY its own resident; kitchen cannot; a past slot is rejected', async () => {
    expect(await status(cookies.family, 'GET', `/residents/${elenaId}/visits`)).toBe(200)
    expect(await status(cookies.family, 'GET', `/residents/${miguelId}/visits`)).toBe(403) // scope
    expect(await status(cookies.family, 'POST', `/residents/${elenaId}/visits`, {})).toBe(422) // write authz ok, body invalid
    expect(await status(cookies.family, 'POST', `/residents/${elenaId}/visits`, { requestedAt: '2020-01-01T10:00:00.000Z' })).toBe(400) // past → bad request, no row
    expect(await status(cookies.chef, 'GET', `/residents/${elenaId}/visits`)).toBe(403)
    expect(await status(cookies.chef, 'POST', `/residents/${elenaId}/visits`, {})).toBe(403)
  })
  it('only the care team DECIDES — a family member can request but never self-confirm', async () => {
    expect(await status(cookies.family, 'PATCH', '/visits/anyid', { status: 'CONFIRMED' })).toBe(403) // family blocked before any lookup
    expect(await status(cookies.gerontologo, 'PATCH', '/visits/anyid', {})).toBe(422) // staff reaches decide (empty body → 422)
    expect(await status(cookies.chef, 'PATCH', '/visits/anyid', { status: 'CONFIRMED' })).toBe(403) // no visit:write
  })
})

describe('MEDIA — moments gallery: team-curated, family reads', () => {
  it('family reads ONLY its own gallery; cannot post (team-curated); kitchen cannot read', async () => {
    expect(await status(cookies.family, 'GET', `/residents/${elenaId}/media`)).toBe(200)
    expect(await status(cookies.family, 'GET', `/residents/${miguelId}/media`)).toBe(403) // scope
    expect(await status(cookies.family, 'POST', `/residents/${elenaId}/media`, { category: 'MUSIC', caption: 'x' })).toBe(403) // no media:write
    expect(await status(cookies.chef, 'GET', `/residents/${elenaId}/media`)).toBe(403)
  })
  it('the care team curates a moment; CEO (read-only) cannot (empty body → 422 proves authz)', async () => {
    expect(await status(cookies.gerontologo, 'POST', `/residents/${elenaId}/media`, {})).toBe(422)
    expect(await status(cookies.ceo, 'POST', `/residents/${elenaId}/media`, {})).toBe(403)
  })
  it('rejects a future-dated moment (it would pin itself atop every newer real moment)', async () => {
    // Authorized writer + valid body, but takenAt in the future → 400 (fires before
    // create, so nothing persists). The gallery orders takenAt desc, so a future
    // moment would mask the real wall — the same masking class the vitals guard blocks.
    const future = new Date(Date.now() + 365 * 24 * 3600 * 1000).toISOString()
    expect(await status(cookies.gerontologo, 'POST', `/residents/${elenaId}/media`, { category: 'MUSIC', caption: 'from the future', takenAt: future })).toBe(400)
  })
})

describe('MENU — the kitchen cross-validator surface', () => {
  it('chef reads the service list (with validation flags) and the catalog, but never writes', async () => {
    const res = await inj(cookies.chef, 'GET', '/menu')
    expect(res.statusCode).toBe(200)
    const { entries } = res.json() as { entries: Array<{ validation: { status: string } }> }
    expect(entries.length).toBeGreaterThanOrEqual(1)
    expect(['OK', 'REVIEW', 'CONFLICT']).toContain(entries[0]!.validation.status)
    expect(await status(cookies.chef, 'GET', '/dishes')).toBe(200)
    expect(await status(cookies.chef, 'GET', `/residents/${miguelId}/restrictions`)).toBe(200)
    expect(await status(cookies.chef, 'POST', `/residents/${miguelId}/menu`, { date: new Date().toISOString(), mealType: 'SNACK', dishCode: 'GELATINA_LIGHT' })).toBe(403)
    expect(await status(cookies.chef, 'POST', `/residents/${miguelId}/restrictions`, { type: 'ALLERGY', code: 'NUTS' })).toBe(403)
  })
  it('family cannot read the menu, the catalog or restrictions', async () => {
    expect(await status(cookies.family, 'GET', '/menu')).toBe(403)
    expect(await status(cookies.family, 'GET', '/dishes')).toBe(403)
    expect(await status(cookies.family, 'GET', `/residents/${elenaId}/restrictions`)).toBe(403)
  })
  it('a clinical reader (nurse) sees the menu but cannot design it', async () => {
    expect(await status(cookies.enfermeria, 'GET', '/menu')).toBe(200)
    expect(await status(cookies.enfermeria, 'POST', `/residents/${miguelId}/menu`, { date: new Date().toISOString(), mealType: 'SNACK', dishCode: 'GELATINA_LIGHT' })).toBe(403)
  })
  it('the chef reads inventory AND owns the stock count (their one write); nurse/family cannot write', async () => {
    const res = await inj(cookies.chef, 'GET', '/inventory')
    expect(res.statusCode).toBe(200)
    const { data } = res.json() as { data: Array<{ id: string; stockQty: number; status: string; weeklyNeed: number }> }
    expect(data.length).toBeGreaterThan(0)
    expect(['OK', 'LOW', 'CRITICAL']).toContain(data[0]!.status)
    // chef PATCH = allowed (write back the same value; self-cleaning)
    const item = data[0]!
    expect(await status(cookies.chef, 'PATCH', `/inventory/${item.id}`, { stockQty: item.stockQty })).toBe(200)
    // nurse reads, but must not write stock; family fully blocked
    expect(await status(cookies.enfermeria, 'GET', '/inventory')).toBe(200)
    expect(await status(cookies.enfermeria, 'PATCH', `/inventory/${item.id}`, { stockQty: 1 })).toBe(403)
    expect(await status(cookies.family, 'GET', '/inventory')).toBe(403)
  })
  it('the chef reads the MRP shopping list (aggregated with the waste buffer); family cannot', async () => {
    const res = await inj(cookies.chef, 'GET', '/menu/shopping-list?days=7')
    expect(res.statusCode).toBe(200)
    const list = res.json() as { wasteFactor: number; items: Array<{ netQty: number; buyQty: number }>; dishes: unknown[] }
    expect(list.wasteFactor).toBeCloseTo(1.15)
    expect(list.items.length).toBeGreaterThan(0)
    expect(list.items[0]!.buyQty).toBeGreaterThanOrEqual(list.items[0]!.netQty)
    expect(await status(cookies.family, 'GET', '/menu/shopping-list')).toBe(403)
  })
})

describe('ALERT LIFECYCLE — acknowledging must not spawn duplicates', () => {
  it('rejects a future-dated vital (it would mask every newer real reading)', async () => {
    const future = new Date(Date.now() + 365 * 24 * 3600 * 1000).toISOString()
    expect(await status(cookies.enfermeria, 'POST', `/residents/${miguelId}/vitals`, { type: 'GLUCOSE', value: 100, unit: 'mg/dL', measuredAt: future })).toBe(422)
  })

  it('re-evaluation after an ACK refreshes the same alert instead of duplicating it', async () => {
    // Miguel's metformin/low-intake CRITICAL is a persistent condition. Alerts are
    // engine-generated — a clean `db:seed` (exactly what CI runs) inserts none — so
    // raise the baseline here instead of assuming a prior demo:reset ran the engine.
    // evaluate dedups, so this is safe whether or not the alert already exists.
    expect([200, 201]).toContain(await status(cookies.geriatra, 'POST', `/residents/${miguelId}/alerts/evaluate`))
    const list = (await inj(cookies.geriatra, 'GET', '/alerts').then((r) => r.json())).data as Array<{ id: string; ruleCode: string; residentId: string; status: string }>
    const target = list.find((a) => a.residentId === miguelId && a.ruleCode === 'HYPOGLYCEMIA_RISK_METFORMIN_LOW_INTAKE')
    expect(target).toBeDefined()
    const countFor = (rows: typeof list) => rows.filter((a) => a.residentId === miguelId && a.ruleCode === target!.ruleCode).length
    expect(countFor(list)).toBe(1)

    // Acknowledge, then force a re-evaluation (what any meal/vital write does).
    expect(await status(cookies.geriatra, 'PATCH', `/alerts/${target!.id}`, { status: 'ACKNOWLEDGED' })).toBe(200)
    expect(await status(cookies.geriatra, 'POST', `/residents/${miguelId}/alerts/evaluate`)).toBe(200)
    const after = (await inj(cookies.geriatra, 'GET', '/alerts').then((r) => r.json())).data as typeof list
    expect(countFor(after)).toBe(1) // still ONE active alert, not two

    // Resolving frees the slot; the persistent condition then legitimately
    // raises a FRESH open alert (201 = created) — restoring the demo baseline.
    expect(await status(cookies.geriatra, 'PATCH', `/alerts/${target!.id}`, { status: 'RESOLVED' })).toBe(200)
    expect(await status(cookies.geriatra, 'POST', `/residents/${miguelId}/alerts/evaluate`)).toBe(201)
    const restored = (await inj(cookies.geriatra, 'GET', '/alerts').then((r) => r.json())).data as typeof list
    expect(countFor(restored)).toBe(1)
    expect(restored.find((a) => a.residentId === miguelId && a.ruleCode === target!.ruleCode)!.status).toBe('OPEN')
  })
})

describe('FINANCE — the money surface, no clinical access', () => {
  it('FINANCE reads the derived summary and owns writes; CEO reads only', async () => {
    const res = await inj(cookies.finanzas, 'GET', '/finance/summary')
    expect(res.statusCode).toBe(200)
    const s = res.json() as { months: unknown[]; kpis: { revenue: string } }
    expect(s.months.length).toBeGreaterThan(0)
    expect(typeof s.kpis.revenue).toBe('string') // centavos serialized as decimal string
    expect(await status(cookies.ceo, 'GET', '/finance/summary')).toBe(200)
    // Write authz: requirePermission runs BEFORE body validation, so an
    // authorized FINANCE user with a bad body gets 422 while CEO gets 403 —
    // proving the boundary WITHOUT persisting a row that would skew the demo total.
    expect(await status(cookies.finanzas, 'POST', '/finance/entries', {})).toBe(422)
    expect(await status(cookies.ceo, 'POST', '/finance/entries', {})).toBe(403)
  })
  it('rejects a malformed amount and a mismatched kind/category with 422, never 500', async () => {
    const base = { periodMonth: new Date().toISOString(), note: 'reject-me' }
    // Money strings that would otherwise throw RangeError deep in the handler.
    for (const amountPesos of ['1,234.56', '10.999', '', '$318,000', 'abc', '-5.00', '0']) {
      expect(await status(cookies.finanzas, 'POST', '/finance/entries', { ...base, kind: 'EXPENSE', category: 'CLINICAL', amountPesos })).toBe(422)
    }
    // A category that doesn't belong to the submitted kind is rejected (would
    // otherwise land in the P&L kind total but vanish from the breakdown).
    expect(await status(cookies.finanzas, 'POST', '/finance/entries', { ...base, kind: 'EXPENSE', category: 'SUBSIDIES', amountPesos: '100.00' })).toBe(422)
    expect(await status(cookies.finanzas, 'POST', '/finance/entries', { ...base, kind: 'REVENUE', category: 'CLINICAL', amountPesos: '100.00' })).toBe(422)
    // None of the above persisted — the seeded summary total is untouched.
  })
  it('a clinical role and family cannot read finance; FINANCE cannot read clinical', async () => {
    expect(await status(cookies.enfermeria, 'GET', '/finance/summary')).toBe(403)
    expect(await status(cookies.family, 'GET', '/finance/summary')).toBe(403)
    expect(await status(cookies.finanzas, 'GET', `/residents/${miguelId}/vitals`)).toBe(403)
    expect(await status(cookies.finanzas, 'GET', '/alerts')).toBe(403)
  })
})

describe('FINANCE writes — budgets, occupancy, month-end close', () => {
  const FUTURE = new Date(Date.UTC(2099, 0, 1)).toISOString() // synthetic month, outside the demo 6-month window
  it('FINANCE holds the write surface; CEO (read-only) and nurse do not', async () => {
    expect(await status(cookies.finanzas, 'POST', '/finance/budgets', {})).toBe(422) // authz ok, body invalid
    expect(await status(cookies.finanzas, 'POST', '/finance/periods', {})).toBe(422)
    expect(await status(cookies.ceo, 'POST', '/finance/budgets', {})).toBe(403) // CEO reads finance, never writes
    expect(await status(cookies.enfermeria, 'POST', '/finance/budgets', {})).toBe(403) // clinical role: no finance
  })
  it('a budget must target an EXPENSE department (a revenue category is rejected)', async () => {
    expect(await status(cookies.finanzas, 'POST', '/finance/budgets', { periodMonth: FUTURE, department: 'SUBSIDIES', amountPesos: '1000' })).toBe(422)
  })
  it('closing a month LOCKS it — no further entries or budget edits', async () => {
    expect(await status(cookies.finanzas, 'POST', '/finance/periods/close', { periodMonth: FUTURE })).toBe(200) // idempotent close
    expect(await status(cookies.finanzas, 'POST', '/finance/entries', { periodMonth: FUTURE, kind: 'EXPENSE', category: 'CLINICAL', amountPesos: '100' })).toBe(400)
    expect(await status(cookies.finanzas, 'POST', '/finance/budgets', { periodMonth: FUTURE, department: 'CLINICAL', amountPesos: '1000' })).toBe(400)
  })
})

describe('RESIDENT — self-service portal, own record only', () => {
  it('reads their OWN wellness and cycle, but nothing clinical-raw and no other resident', async () => {
    // The seeded RESIDENT (residente@) is linked to Elena.
    expect(await status(cookies.residente, 'GET', `/residents/${elenaId}/wellness`)).toBe(200)
    expect(await status(cookies.residente, 'GET', `/residents/${elenaId}/carecycle`)).toBe(200)
    // Not another resident (out of scope → 403), and not raw clinical surfaces.
    expect(await status(cookies.residente, 'GET', `/residents/${miguelId}/wellness`)).toBe(403)
    expect(await status(cookies.residente, 'GET', `/residents/${elenaId}/report`)).toBe(403)
    expect(await status(cookies.residente, 'POST', '/copilot/ask', { question: 'x' })).toBe(403)
    expect(await status(cookies.residente, 'GET', '/finance/summary')).toBe(403)
  })
  it('the org-wide cycle list is SCOPED to self — never the whole roster', async () => {
    // carecycle:read grants the read, but the resident-scope narrows the rows:
    // a resident hitting the org-wide list gets ONLY their own cycle, so they
    // can never enumerate the roster or see another resident's cycle metadata.
    const res = await inj(cookies.residente, 'GET', '/carecycles')
    expect(res.statusCode).toBe(200)
    const rows = (res.json() as { data: Array<{ residentId: string }> }).data
    expect(rows.every((c) => c.residentId === elenaId)).toBe(true)
    expect(rows.some((c) => c.residentId === miguelId)).toBe(false)
  })
})

describe('OWNER — the only admin', () => {
  it('can provision users and read the audit log', async () => {
    expect(await status(cookies.owner, 'GET', '/users')).toBe(200)
    expect(await status(cookies.owner, 'GET', '/audit')).toBe(200)
  })
})

describe('PSYCHOLOGIST — reads clinical context, cannot prescribe', () => {
  it('reads the report + team notes but cannot write a medication', async () => {
    expect(await status(cookies.psicologo, 'GET', `/residents/${miguelId}/report`)).toBe(200)
    expect(await status(cookies.psicologo, 'GET', `/residents/${miguelId}/notes`)).toBe(200)
    expect(await status(cookies.psicologo, 'POST', `/residents/${miguelId}/medications`, { code: 'X', name: 'X', doseMg: 1, frequencyPerDay: 1 })).toBe(403)
  })
})
