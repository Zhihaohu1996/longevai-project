import { describe, it, expect } from 'vitest'
import {
  ResidentClinicalContext,
  MedicationSnapshot,
  MealAdherenceSnapshot,
} from '../src/modules/alerts/clinical-context.js'
import {
  evaluateRules,
  hypoglycemiaRiskRule,
  lowGlucoseReadingRule,
  hypertensiveReadingRule,
  lowSpo2Rule,
  feverRule,
  averageMealAdherence,
  METFORMIN_DOSE_MG_THRESHOLD,
  LOW_ADHERENCE_PCT,
} from '../src/modules/alerts/rules.js'

// --- fixtures ---------------------------------------------------------------

function metformin(doseMg: number): MedicationSnapshot {
  return { code: 'METFORMIN', name: `Metformina ${doseMg}mg`, doseMg, frequencyPerDay: 2 }
}

/** N meal-adherence samples all at the same percent. */
function adherence(percent: number, n = 3): MealAdherenceSnapshot[] {
  return Array.from({ length: n }, (_, i) => ({
    date: `2026-07-${String(10 + i).padStart(2, '0')}`,
    mealType: 'LUNCH' as const,
    percent,
  }))
}

function ctx(over: Partial<ResidentClinicalContext> = {}): ResidentClinicalContext {
  return {
    residentId: 'r_miguel',
    displayName: 'Miguel Santos',
    medications: [metformin(850)],
    mealAdherence: adherence(60),
    vitals: [],
    ...over,
  }
}

// --- averageMealAdherence ---------------------------------------------------

describe('averageMealAdherence', () => {
  it('returns null below the minimum sample count', () => {
    expect(averageMealAdherence(adherence(50, 2))).toBeNull()
  })
  it('averages the window when there are enough samples', () => {
    const samples = [...adherence(40, 1), ...adherence(80, 1), ...adherence(60, 1)]
    expect(averageMealAdherence(samples)).toBe(60)
  })
})

// --- the flagship rule ------------------------------------------------------

describe('hypoglycemia-risk rule (metformin + low intake)', () => {
  it('fires when dose >= threshold AND average adherence < threshold', () => {
    const hit = hypoglycemiaRiskRule.evaluate(ctx())
    expect(hit).not.toBeNull()
    expect(hit!.ruleCode).toBe('HYPOGLYCEMIA_RISK_METFORMIN_LOW_INTAKE')
    expect(hit!.area).toBe('MEDICATION')
    expect(hit!.residentId).toBe('r_miguel')
  })

  it('does NOT fire below the dose threshold', () => {
    const hit = hypoglycemiaRiskRule.evaluate(
      ctx({ medications: [metformin(METFORMIN_DOSE_MG_THRESHOLD - 1)] }),
    )
    expect(hit).toBeNull()
  })

  it('does NOT fire when adherence is at/above the threshold', () => {
    const hit = hypoglycemiaRiskRule.evaluate(ctx({ mealAdherence: adherence(LOW_ADHERENCE_PCT) }))
    expect(hit).toBeNull()
  })

  it('does NOT fire on too few adherence samples, even if low', () => {
    const hit = hypoglycemiaRiskRule.evaluate(ctx({ mealAdherence: adherence(20, 2) }))
    expect(hit).toBeNull()
  })

  it('does NOT fire when the resident is not on metformin', () => {
    const other: MedicationSnapshot = { code: 'PARACETAMOL', name: 'Paracetamol 500mg', doseMg: 500, frequencyPerDay: 3 }
    expect(hypoglycemiaRiskRule.evaluate(ctx({ medications: [other] }))).toBeNull()
  })

  it('escalates to CRITICAL when intake is very low, WARNING otherwise', () => {
    expect(hypoglycemiaRiskRule.evaluate(ctx({ mealAdherence: adherence(40) }))!.severity).toBe('CRITICAL')
    expect(hypoglycemiaRiskRule.evaluate(ctx({ mealAdherence: adherence(65) }))!.severity).toBe('WARNING')
  })

  it('matches the medication code case-insensitively and uses the highest dose', () => {
    const meds: MedicationSnapshot[] = [
      { code: 'metformin', name: 'Metformina 500', doseMg: 500, frequencyPerDay: 2 },
      { code: 'Metformin', name: 'Metformina 1000', doseMg: 1000, frequencyPerDay: 1 },
    ]
    const hit = hypoglycemiaRiskRule.evaluate(ctx({ medications: meds }))
    expect(hit).not.toBeNull()
    expect(hit!.evidence.doseMg).toBe(1000)
  })

  it('records the numbers behind the decision as evidence', () => {
    const hit = hypoglycemiaRiskRule.evaluate(ctx({ mealAdherence: adherence(60) }))!
    expect(hit.evidence).toMatchObject({
      medicationCode: 'METFORMIN',
      doseMg: 850,
      avgAdherencePct: 60,
      adherenceSamples: 3,
    })
  })

  it('emits bilingual text that interpolates the real values', () => {
    const hit = hypoglycemiaRiskRule.evaluate(ctx({ mealAdherence: adherence(60) }))!
    expect(hit.title.es).toBeTruthy()
    expect(hit.title.en).toBeTruthy()
    expect(hit.detail.es).toContain('850')
    expect(hit.detail.es).toContain('60%')
    expect(hit.detail.en).toContain('850')
    expect(hit.detail.en).toContain('60%')
  })
})

// --- the vitals-driven low-glucose rule -------------------------------------

function glucose(value: number) {
  return [{ type: 'GLUCOSE', value, unit: 'mg/dL', measuredAt: '2026-07-20T08:00:00.000Z' }]
}

describe('low-glucose reading rule (fires on a recorded vital)', () => {
  it('WARNING for a hypoglycemic reading with no glucose-lowering med', () => {
    const hit = lowGlucoseReadingRule.evaluate(ctx({ medications: [], vitals: glucose(60) }))
    expect(hit).not.toBeNull()
    expect(hit!.ruleCode).toBe('HYPOGLYCEMIA_LOW_GLUCOSE_READING')
    expect(hit!.area).toBe('CLINICAL')
    expect(hit!.severity).toBe('WARNING')
  })

  it('escalates to CRITICAL when the resident is on metformin', () => {
    // ctx() default medication is metformin 850
    const hit = lowGlucoseReadingRule.evaluate(ctx({ vitals: glucose(60) }))
    expect(hit!.severity).toBe('CRITICAL')
    expect(hit!.evidence.onGlucoseLoweringMed).toBe(true)
  })

  it('is CRITICAL for a severe reading even without any medication', () => {
    const hit = lowGlucoseReadingRule.evaluate(ctx({ medications: [], vitals: glucose(50) }))
    expect(hit!.severity).toBe('CRITICAL')
  })

  it('does NOT fire for an in-range glucose reading', () => {
    expect(lowGlucoseReadingRule.evaluate(ctx({ medications: [], vitals: glucose(90) }))).toBeNull()
  })

  it('does NOT fire when there is no glucose reading', () => {
    expect(lowGlucoseReadingRule.evaluate(ctx({ medications: [], vitals: [] }))).toBeNull()
  })

  it('emits bilingual text with the reading and threshold', () => {
    const hit = lowGlucoseReadingRule.evaluate(ctx({ medications: [], vitals: glucose(60) }))!
    expect(hit.detail.en).toContain('60')
    expect(hit.detail.en).toContain('70')
    expect(hit.detail.es).toContain('60')
  })
})

// --- other vitals-driven safety rules ---------------------------------------

function vital(type: string, value: number) {
  return { type, value, unit: '', measuredAt: '2026-07-20T08:00:00.000Z' }
}
const noMeds = { medications: [] }

describe('hypertensive-reading rule', () => {
  it('CRITICAL in the crisis range', () => {
    expect(hypertensiveReadingRule.evaluate(ctx({ ...noMeds, vitals: [vital('BP_SYSTOLIC', 185)] }))!.severity).toBe('CRITICAL')
    expect(hypertensiveReadingRule.evaluate(ctx({ ...noMeds, vitals: [vital('BP_DIASTOLIC', 115)] }))!.severity).toBe('CRITICAL')
  })
  it('WARNING in the high range', () => {
    expect(hypertensiveReadingRule.evaluate(ctx({ ...noMeds, vitals: [vital('BP_SYSTOLIC', 165)] }))!.severity).toBe('WARNING')
  })
  it('does not fire for a normal reading or when BP is absent', () => {
    expect(hypertensiveReadingRule.evaluate(ctx({ ...noMeds, vitals: [vital('BP_SYSTOLIC', 130)] }))).toBeNull()
    expect(hypertensiveReadingRule.evaluate(ctx({ ...noMeds, vitals: [] }))).toBeNull()
  })
})

describe('low-SpO2 rule', () => {
  it('CRITICAL below 88, WARNING below 92', () => {
    expect(lowSpo2Rule.evaluate(ctx({ ...noMeds, vitals: [vital('SPO2', 85)] }))!.severity).toBe('CRITICAL')
    expect(lowSpo2Rule.evaluate(ctx({ ...noMeds, vitals: [vital('SPO2', 90)] }))!.severity).toBe('WARNING')
  })
  it('does not fire for a normal reading', () => {
    expect(lowSpo2Rule.evaluate(ctx({ ...noMeds, vitals: [vital('SPO2', 97)] }))).toBeNull()
  })
})

describe('fever rule', () => {
  it('CRITICAL for a high fever, WARNING for a mild fever', () => {
    expect(feverRule.evaluate(ctx({ ...noMeds, vitals: [vital('TEMPERATURE', 40)] }))!.severity).toBe('CRITICAL')
    expect(feverRule.evaluate(ctx({ ...noMeds, vitals: [vital('TEMPERATURE', 38.3)] }))!.severity).toBe('WARNING')
  })
  it('does not fire for a normal temperature', () => {
    expect(feverRule.evaluate(ctx({ ...noMeds, vitals: [vital('TEMPERATURE', 36.8)] }))).toBeNull()
  })
})

// --- engine entry point -----------------------------------------------------

describe('evaluateRules', () => {
  it('returns the alerts that fired', () => {
    expect(evaluateRules(ctx())).toHaveLength(1)
  })
  it('returns an empty array when nothing fires', () => {
    expect(evaluateRules(ctx({ medications: [] }))).toEqual([])
  })
  it('can fire multiple rules at once (metformin+low intake AND a low glucose reading)', () => {
    const alerts = evaluateRules(ctx({ vitals: glucose(58) }))
    const codes = alerts.map((a) => a.ruleCode).sort()
    expect(codes).toEqual([
      'HYPOGLYCEMIA_LOW_GLUCOSE_READING',
      'HYPOGLYCEMIA_RISK_METFORMIN_LOW_INTAKE',
    ])
  })
})
