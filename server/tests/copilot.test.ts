import { describe, it, expect } from 'vitest'
import { DeterministicProvider } from '../src/modules/copilot/deterministic-provider.js'
import type { CopilotAlert, CopilotContext, CopilotResidentDetail } from '../src/modules/copilot/types.js'

/**
 * The DeterministicProvider is pure (no DB, no env) and is what answers the
 * copilot until an ANTHROPIC_API_KEY makes it Claude — so it must ground every
 * answer in the context it's given and never leak a hardcoded/fake figure.
 */

const provider = new DeterministicProvider()
const ask = (q: string, ctx: CopilotContext): Promise<string> => provider.answer(q, ctx).then((a) => a.answer)

// --- fixtures ---------------------------------------------------------------

function alert(over: Partial<CopilotAlert> = {}): CopilotAlert {
  return {
    residentId: 'r_miguel',
    residentName: 'Miguel Santos',
    room: '15',
    severity: 'CRITICAL',
    area: 'MEDICATION',
    title: 'Dosis alta de metformina con baja ingesta',
    detail: 'Metformina 850 mg con adherencia 47%.',
    ...over,
  }
}

function ctxWith(items: CopilotAlert[], over: Partial<CopilotContext> = {}): CopilotContext {
  const bySeverity = { CRITICAL: 0, WARNING: 0, INFO: 0 }
  for (const a of items) bySeverity[a.severity] += 1
  return {
    orgId: 'o1',
    lang: 'es',
    residents: { total: 3, byRisk: { GREEN: 1, YELLOW: 1, RED: 1 } },
    alerts: { active: items.length, bySeverity, items },
    resident: null,
    ...over,
  }
}

function resident(over: Partial<CopilotResidentDetail> = {}): CopilotResidentDetail {
  return {
    residentId: 'r_miguel',
    displayName: 'Miguel Santos',
    room: '15',
    age: 87,
    riskLevel: 'RED',
    vitals: [
      { type: 'BP_SYSTOLIC', value: 122, unit: 'mmHg', measuredAt: '2026-07-20T12:00:00.000Z' },
      { type: 'GLUCOSE', value: 93, unit: 'mg/dL', measuredAt: '2026-07-20T12:00:00.000Z' },
    ],
    medications: [{ name: 'Metformina 850 mg', doseMg: 850, frequencyPerDay: 2 }],
    mealAveragePct: 47,
    assessments: [
      { type: 'GDS', score: 9, assessedAt: '2026-07-15T10:00:00.000Z' },
      { type: 'BARTHEL', score: 55, assessedAt: '2026-07-15T10:00:00.000Z' },
    ],
    alerts: [alert()],
    ...over,
  }
}

// --- org-scoped intents -----------------------------------------------------

describe('risk intent', () => {
  it('says all-clear grounded in the real resident count when there are no alerts', async () => {
    const out = await ask('¿riesgo hoy?', ctxWith([]))
    expect(out).toMatch(/Sin residentes en riesgo activo/i)
    expect(out).toContain('3') // the real total, not a hardcoded figure
  })

  it('lists flagged residents worst-first with their real names and titles', async () => {
    const items = [
      alert({ residentId: 'r_elena', residentName: 'Elena Morales', room: '12', severity: 'WARNING', title: 'Glucosa baja' }),
      alert(), // Miguel, CRITICAL
    ]
    const out = await ask('residentes en riesgo', ctxWith(items))
    expect(out).toContain('Miguel Santos')
    expect(out).toContain('Elena Morales')
    // CRITICAL resident appears before the WARNING one
    expect(out.indexOf('Miguel Santos')).toBeLessThan(out.indexOf('Elena Morales'))
    expect(out).toMatch(/CRÍTICO/)
  })

  it('groups multiple alerts for the same resident onto one line', async () => {
    const items = [alert({ title: 'Alerta A' }), alert({ title: 'Alerta B', severity: 'WARNING' })]
    const out = await ask('riesgo', ctxWith(items))
    expect(out).toMatch(/atención \(1\)/i) // one resident, not two
    expect(out).toContain('Alerta A')
    expect(out).toContain('Alerta B')
  })
})

describe('summary intent', () => {
  it('reports the real live numbers', async () => {
    const out = await ask('dame un resumen del día', ctxWith([alert(), alert({ severity: 'WARNING' })]))
    expect(out).toContain('Residentes activos: 3')
    expect(out).toMatch(/Alertas activas: 2/)
    expect(out).toMatch(/1 estable · 1 vigilancia · 1 alto/)
  })

  it('answers in English when lang is en', async () => {
    const out = await ask('summary', ctxWith([], { lang: 'en' }))
    expect(out).toContain('Active residents: 3')
  })
})

describe('plan intent', () => {
  it('references the worst real case and is explicitly advisory', async () => {
    const out = await ask('¿qué plan sugieres?', ctxWith([alert()]))
    expect(out).toContain('Miguel Santos')
    expect(out).toMatch(/validación del clínico|advisory/i)
  })
  it('degrades gracefully when there is nothing to plan for', async () => {
    const out = await ask('plan', ctxWith([]))
    expect(out).toMatch(/no hay conflictos abiertos/i)
  })
})

describe('fallback', () => {
  it('offers capabilities grounded in the current snapshot', async () => {
    const out = await ask('hola', ctxWith([alert()]))
    expect(out).toMatch(/3 residentes/)
    expect(out).toMatch(/Riesgo/)
  })
})

// --- resident-scoped -------------------------------------------------------

describe('resident-scoped: structured card', () => {
  it('renders vitals labels, meds and alerts, without duplicating the dose', async () => {
    const out = await ask('analiza a este residente', ctxWith([], { resident: resident() }))
    expect(out).toContain('Miguel Santos')
    expect(out).toContain('Presión sistólica') // BP_SYSTOLIC mapped to a label
    expect(out).toContain('Metformina 850 mg ×2/día')
    expect(out).not.toContain('850 mg 850 mg') // dedup guard
    expect(out).toMatch(/47%/)
    expect(out).toContain('GDS 9') // latest assessment scale surfaced
  })
})

describe('resident-scoped: AI narrative', () => {
  it('returns prose (not the bullet card) when a summary is requested', async () => {
    const out = await ask('Redacta un resumen clínico breve para el reporte', ctxWith([], { resident: resident() }))
    expect(out).toMatch(/riesgo alto/i)
    expect(out).toContain('47%')
    expect(out).toMatch(/más recientes registran/) // prose phrasing
    expect(out).toMatch(/Escalas recientes:.*GDS 9/) // assessments woven in
    expect(out).not.toContain('• ') // not the structured card
    expect(out).toMatch(/validación clínica/i) // advisory disclaimer
  })

  it('pluralizes correctly in English (single alert)', async () => {
    const out = await ask('draft a summary for the report', ctxWith([], { resident: resident(), lang: 'en' }))
    expect(out).toContain('is 1 active coordination alert')
    expect(out).not.toMatch(/alert\(s\)/)
  })
})
