import { describe, it, expect } from 'vitest'
import { AssessmentType, VitalType } from '@prisma/client'
import { computeQuadrant, weekOf, QUADRANT_TARGETS } from '../src/modules/carecycle/quadrant.js'

/**
 * The 4-quadrant report is pure math over the real series — these tests pin
 * the bucketing, the GDS inversion, the in-range ratio and the baseline/current
 * semantics the radar and evolution charts rely on.
 */

const DAY = 24 * 60 * 60 * 1000
const start = new Date('2026-06-01T00:00:00.000Z')
const inWeek = (week: number, dayOffset = 0) => new Date(start.getTime() + ((week - 1) * 7 + dayOffset) * DAY + 10 * 3_600_000)

describe('weekOf', () => {
  it('maps the start day to week 1 and advances every 7 days', () => {
    expect(weekOf(start, start)).toBe(1)
    expect(weekOf(new Date(start.getTime() + 6 * DAY), start)).toBe(1)
    expect(weekOf(new Date(start.getTime() + 7 * DAY), start)).toBe(2)
    expect(weekOf(new Date(start.getTime() + 20 * DAY), start)).toBe(3)
  })
  it('returns null before the cycle start', () => {
    expect(weekOf(new Date(start.getTime() - DAY), start)).toBeNull()
  })
})

describe('computeQuadrant', () => {
  const assessments = [
    { type: AssessmentType.BARTHEL, score: 60, assessedAt: inWeek(1) },
    { type: AssessmentType.BARTHEL, score: 70, assessedAt: inWeek(3) },
    { type: AssessmentType.GDS, score: 10, assessedAt: inWeek(1) }, // → (15-10)/15*100 = 33
    { type: AssessmentType.GDS, score: 5, assessedAt: inWeek(3) }, //  → 67
  ]
  const meals = [
    { percent: 80, date: inWeek(1) },
    { percent: 90, date: inWeek(3) },
  ]
  const vitals = [
    { type: VitalType.GLUCOSE, value: 100, measuredAt: inWeek(1) }, // in range
    { type: VitalType.GLUCOSE, value: 160, measuredAt: inWeek(1) }, // out of range
    { type: VitalType.SPO2, value: 97, measuredAt: inWeek(3) }, //     in range
    { type: VitalType.WEIGHT, value: 70, measuredAt: inWeek(3) }, //   no defined range → ignored
  ]
  const dto = computeQuadrant(start, 3, 16, assessments, meals, vitals)

  it('keeps the fixed dimension order with the doc-grounded targets', () => {
    expect(dto.dimensions.map((d) => d.key)).toEqual(['physical', 'nutritional', 'emotional', 'clinical'])
    expect(dto.dimensions.map((d) => d.target)).toEqual([
      QUADRANT_TARGETS.physical, QUADRANT_TARGETS.nutritional, QUADRANT_TARGETS.emotional, QUADRANT_TARGETS.clinical,
    ])
  })

  it('derives baseline (earliest week) / current (latest week) / delta per dimension', () => {
    const byKey = Object.fromEntries(dto.dimensions.map((d) => [d.key, d]))
    expect(byKey.physical).toMatchObject({ baseline: 60, current: 70, delta: 10 })
    expect(byKey.emotional).toMatchObject({ baseline: 33, current: 67, delta: 34 })
    expect(byKey.nutritional).toMatchObject({ baseline: 80, current: 90, delta: 10 })
    // week 1: 1 of 2 glucose readings in range → 50; week 3: SPO2 in range → 100 (WEIGHT ignored)
    expect(byKey.clinical).toMatchObject({ baseline: 50, current: 100, delta: 50 })
  })

  it('emits one evolution row per elapsed week, with honest nulls for gaps', () => {
    expect(dto.evolution.map((r) => r.week)).toEqual([1, 2, 3])
    expect(dto.evolution[1]).toEqual({ week: 2, physical: null, nutritional: null, emotional: null, clinical: null })
    expect(dto.evolution[2]!.physical).toBe(70)
  })

  it('ignores data outside the cycle window', () => {
    const noisy = computeQuadrant(start, 2, 16, [
      { type: AssessmentType.BARTHEL, score: 99, assessedAt: new Date(start.getTime() - 7 * DAY) }, // pre-cycle
      { type: AssessmentType.BARTHEL, score: 55, assessedAt: inWeek(1) },
    ], [], [])
    const physical = noisy.dimensions.find((d) => d.key === 'physical')!
    expect(physical.baseline).toBe(55)
    expect(physical.current).toBe(55)
  })

  it('returns all-null dimensions when a quadrant has no data at all', () => {
    const empty = computeQuadrant(start, 2, 16, [], [], [])
    for (const d of empty.dimensions) {
      expect(d.baseline).toBeNull()
      expect(d.current).toBeNull()
      expect(d.delta).toBeNull()
    }
  })
})
