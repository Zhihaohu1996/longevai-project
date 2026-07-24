import { describe, it, expect } from 'vitest'
import { AlertSeverity, RiskLevel } from '@prisma/client'
import { deidentify, COPILOT_PROMPT_VERSION } from '../src/modules/copilot/anthropic-provider.js'
import type { CopilotContext } from '../src/modules/copilot/types.js'

/**
 * The de-identification boundary is the ONLY thing standing between resident PHI
 * and Anthropic. These tests assert that no real name or room number can appear
 * in the outbound JSON, and that the answer's codes map back to real names.
 */
const ctx: CopilotContext = {
  orgId: 'org1',
  lang: 'es',
  residents: { total: 3, byRisk: { [RiskLevel.GREEN]: 1, [RiskLevel.YELLOW]: 1, [RiskLevel.RED]: 1 } },
  alerts: {
    active: 2,
    bySeverity: { [AlertSeverity.CRITICAL]: 1, [AlertSeverity.WARNING]: 1, [AlertSeverity.INFO]: 0 },
    items: [
      { residentId: 'r-miguel', residentName: 'Miguel Santos', room: '15', severity: AlertSeverity.CRITICAL, area: 'clinical', title: 'Riesgo', detail: 'Miguel Santos: metformina + baja ingesta' },
      { residentId: 'r-elena', residentName: 'Elena Morales', room: '12', severity: AlertSeverity.WARNING, area: 'clinical', title: 'Glucosa', detail: 'Elena Morales: glucosa baja' },
    ],
  },
  resident: {
    residentId: 'r-miguel',
    displayName: 'Miguel Santos',
    room: '15',
    age: 96,
    riskLevel: RiskLevel.RED,
    vitals: [{ type: 'GLUCOSE', value: 62, unit: 'mg/dL', measuredAt: '2026-07-24T10:00:00.000Z' }],
    medications: [{ name: 'Metformina', doseMg: 850, frequencyPerDay: 2 }],
    mealAveragePct: 47,
    assessments: [{ type: 'BARTHEL', score: 40, assessedAt: '2026-07-20T10:00:00.000Z' }],
    alerts: [
      { residentId: 'r-miguel', residentName: 'Miguel Santos', room: '15', severity: AlertSeverity.CRITICAL, area: 'clinical', title: 'Riesgo', detail: 'Miguel Santos: metformina + baja ingesta' },
    ],
  },
}

describe('copilot de-identification (outbound PII boundary)', () => {
  const { compact, restore } = deidentify(ctx)
  const json = JSON.stringify(compact)

  it('leaks no real name and no room number into the outbound JSON', () => {
    expect(json).not.toContain('Miguel')
    expect(json).not.toContain('Santos')
    expect(json).not.toContain('Elena')
    expect(json).not.toContain('Morales')
    // Room numbers are quasi-identifiers — dropped entirely.
    expect(json).not.toMatch(/"room"/)
  })

  it('replaces names with stable codes, even inside alert detail text', () => {
    expect(json).toContain('Residente 1') // Miguel, first seen
    expect(json).toContain('Residente 2') // Elena
    // The name embedded in the free-text detail is scrubbed too.
    expect(json).toContain('Residente 1: metformina + baja ingesta')
  })

  it('preserves the clinical signal (vitals, meds, scores) the model needs', () => {
    expect(json).toContain('GLUCOSE')
    expect(json).toContain('Metformina')
    expect(json).toContain('850')
    expect(json).toContain('47')
  })

  it('coarsens age (90+ → 90) and timestamps (date only) as quasi-identifiers', () => {
    // HIPAA Safe Harbor: ages over 89 aggregate to a single bucket → 96 becomes 90.
    expect(json).toContain('"age":90')
    expect(json).not.toContain('"age":96')
    // Vitals/assessments carry the date only — never the time of day.
    expect(json).not.toContain('T10:00:00')
    expect(json).toContain('2026-07-24') // vitals date preserved
    expect(json).toContain('2026-07-20') // assessment date preserved
  })

  it('restore() maps codes in the answer back to real names for local staff', () => {
    expect(restore('**Residente 1** requiere revisión; Residente 2 estable.')).toBe(
      '**Miguel Santos** requiere revisión; Elena Morales estable.',
    )
  })

  it('exposes a prompt version tag', () => {
    expect(COPILOT_PROMPT_VERSION).toMatch(/^copilot-/)
  })
})
