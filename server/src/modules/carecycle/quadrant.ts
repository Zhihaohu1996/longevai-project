import { AssessmentType, VitalType } from '@prisma/client'
import { DAY_MS, utcMidnight, type Bilingual } from './service.js'

/**
 * The 4-quadrant evolution report — the "signature output" of the 16-week
 * cycle (leadership System Architecture doc): Physical / Nutritional /
 * Emotional / Clinical progress vs. the Week-1 baseline.
 *
 * NOT stored — DERIVED from the real series the specialists already record:
 *   physical    = Barthel (0..100, used as-is)
 *   emotional   = GDS inverted to 0..100: (15 - gds) / 15 * 100
 *   nutritional = meal-adherence percent
 *   clinical    = % of vital readings inside their healthy range
 * All pure functions over plain rows, so the math is unit-testable without a DB.
 */

export type QuadrantKey = 'physical' | 'nutritional' | 'emotional' | 'clinical'

// Fixed presentation order (matches the doc: Físico · Nutricional · Emocional · Clínico).
export const QUADRANT_ORDER: QuadrantKey[] = ['physical', 'nutritional', 'emotional', 'clinical']

export const QUADRANT_LABELS: Record<QuadrantKey, Bilingual> = {
  physical: { es: 'Físico', en: 'Physical' },
  nutritional: { es: 'Nutricional', en: 'Nutritional' },
  emotional: { es: 'Emocional', en: 'Emotional' },
  clinical: { es: 'Clínico', en: 'Clinical' },
}

// End-of-cycle targets, grounded in the leadership KPI tables:
//   physical 80    — fall-prevention protocol treats Barthel < 80 as at-risk
//   emotional 67   — GDS <= 5 = low risk → (15-5)/15*100
//   nutritional 90 — "Meal adherence rate >= 90%"
//   clinical 85    — "% residents with glucose within acceptable range >= 85%"
export const QUADRANT_TARGETS: Record<QuadrantKey, number> = {
  physical: 80,
  nutritional: 90,
  emotional: 67,
  clinical: 85,
}

// Healthy ranges (inclusive) for the clinical in-range ratio. Mirrors the rule
// engine's thresholds (hypertension 140, hypoglycemia 70, SpO2 95).
const VITAL_RANGES: Partial<Record<VitalType, [number, number]>> = {
  [VitalType.BP_SYSTOLIC]: [90, 139],
  [VitalType.BP_DIASTOLIC]: [60, 89],
  [VitalType.GLUCOSE]: [70, 130],
  [VitalType.SPO2]: [95, 100],
  [VitalType.HEART_RATE]: [60, 100],
}

/** Cycle week (1-based) a timestamp falls in; null if before the cycle start. */
export function weekOf(at: Date, cycleStart: Date): number | null {
  const days = Math.floor((utcMidnight(at) - utcMidnight(cycleStart)) / DAY_MS)
  if (days < 0) return null
  return Math.floor(days / 7) + 1
}

export type AssessmentRow = { type: AssessmentType; score: number; assessedAt: Date }
export type MealRow = { percent: number; date: Date }
export type VitalRow = { type: VitalType; value: number; measuredAt: Date }

export type QuadrantDimension = {
  key: QuadrantKey
  label: Bilingual
  baseline: number | null
  current: number | null
  target: number
  delta: number | null
}

export type QuadrantEvolutionRow = {
  week: number
  physical: number | null
  nutritional: number | null
  emotional: number | null
  clinical: number | null
}

export type QuadrantDTO = {
  currentWeek: number
  lengthWeeks: number
  dimensions: QuadrantDimension[]
  evolution: QuadrantEvolutionRow[]
}

const avg = (xs: number[]): number | null => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null)

export function computeQuadrant(
  cycleStart: Date,
  currentWeek: number,
  lengthWeeks: number,
  assessments: AssessmentRow[],
  meals: MealRow[],
  vitals: VitalRow[],
): QuadrantDTO {
  // Per-week buckets of raw values, per dimension.
  const buckets: Record<QuadrantKey, Map<number, number[]>> = {
    physical: new Map(),
    nutritional: new Map(),
    emotional: new Map(),
    clinical: new Map(),
  }
  const push = (key: QuadrantKey, week: number | null, value: number) => {
    if (week === null || week < 1 || week > currentWeek) return
    const arr = buckets[key].get(week) ?? []
    arr.push(value)
    buckets[key].set(week, arr)
  }

  for (const a of assessments) {
    if (a.type === AssessmentType.BARTHEL) push('physical', weekOf(a.assessedAt, cycleStart), a.score)
    // GDS 0..15, higher = worse → invert onto 0..100 so all quadrants read "higher is better".
    if (a.type === AssessmentType.GDS) push('emotional', weekOf(a.assessedAt, cycleStart), ((15 - a.score) / 15) * 100)
  }
  for (const m of meals) push('nutritional', weekOf(m.date, cycleStart), m.percent)
  for (const v of vitals) {
    const range = VITAL_RANGES[v.type]
    if (!range) continue // types without a defined healthy range don't count
    push('clinical', weekOf(v.measuredAt, cycleStart), v.value >= range[0] && v.value <= range[1] ? 100 : 0)
  }

  // Weekly evolution rows for the whole elapsed cycle; weeks without data stay
  // null — the chart shows the honest gap instead of inventing a value.
  const evolution: QuadrantEvolutionRow[] = []
  for (let week = 1; week <= currentWeek; week++) {
    const rowOf = (key: QuadrantKey) => {
      const v = avg(buckets[key].get(week) ?? [])
      return v === null ? null : Math.round(v)
    }
    evolution.push({ week, physical: rowOf('physical'), nutritional: rowOf('nutritional'), emotional: rowOf('emotional'), clinical: rowOf('clinical') })
  }

  // Baseline = the WEEK-1 value specifically (leadership: "compared to the
  // Week-1 baseline"). If week 1 has no recorded value for a dimension, its
  // baseline stays null and the delta is suppressed — never silently
  // substituted with a later week (which would mislabel the "vs Week-1" delta).
  const week1 = evolution.find((r) => r.week === 1) ?? null
  const dimensions: QuadrantDimension[] = QUADRANT_ORDER.map((key) => {
    const series = evolution.map((r) => r[key]).filter((v): v is number => v !== null)
    const baseline = week1 ? week1[key] : null
    const current = series.length ? series[series.length - 1]! : null
    return {
      key,
      label: QUADRANT_LABELS[key],
      baseline,
      current,
      target: QUADRANT_TARGETS[key],
      delta: baseline !== null && current !== null ? current - baseline : null,
    }
  })

  return { currentWeek, lengthWeeks, dimensions, evolution }
}
