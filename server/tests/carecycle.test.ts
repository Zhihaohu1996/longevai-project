import { describe, it, expect } from 'vitest'
import { CareMilestoneType } from '@prisma/client'
import { currentWeek, phaseForWeek, milestoneStatus, toCareCycleDTO } from '../src/modules/carecycle/service.js'

/**
 * CareCycle derivation is pure (week/phase/milestone status computed from
 * startDate + now). These are the guarantees the dashboards rely on, so they
 * must never drift with a refactor.
 */

const DAY = 24 * 60 * 60 * 1000
const startForWeek = (week: number, now: Date) => new Date(now.getTime() - (week - 1) * 7 * DAY)

describe('currentWeek', () => {
  const now = new Date('2026-07-23T12:00:00.000Z')

  it('is week 1 on the start day', () => {
    expect(currentWeek(now, 16, now)).toBe(1)
  })

  it('advances one week per 7 days', () => {
    expect(currentWeek(startForWeek(8, now), 16, now)).toBe(8)
    expect(currentWeek(startForWeek(12, now), 16, now)).toBe(12)
  })

  it('clamps to [1, lengthWeeks]', () => {
    // A start 30 weeks ago must not exceed the 16-week length.
    expect(currentWeek(startForWeek(30, now), 16, now)).toBe(16)
    // A future start clamps up to 1, never 0 or negative.
    expect(currentWeek(new Date(now.getTime() + 5 * DAY), 16, now)).toBe(1)
  })

  it('ignores the time-of-day component (date-only math)', () => {
    const start = new Date('2026-07-01T23:30:00.000Z')
    const later = new Date('2026-07-15T00:15:00.000Z') // 14 days later by date
    expect(currentWeek(start, 16, later)).toBe(3) // floor(14/7)+1
  })
})

describe('phaseForWeek — the 4 Modelo Plenitud process phases', () => {
  it('maps weeks to the leadership-doc phases', () => {
    expect(phaseForWeek(1).key).toBe('INTAKE')
    expect(phaseForWeek(2).key).toBe('INTAKE')
    expect(phaseForWeek(3).key).toBe('PLANNING')
    expect(phaseForWeek(4).key).toBe('PLANNING')
    expect(phaseForWeek(5).key).toBe('MONITORING')
    expect(phaseForWeek(8).key).toBe('MONITORING') // the Week-8 midpoint is inside monitoring
    expect(phaseForWeek(15).key).toBe('MONITORING')
    expect(phaseForWeek(16).key).toBe('CLOSURE')
  })
})

describe('milestoneStatus', () => {
  it('completion is EXPLICIT — a passed but uncompleted checkpoint is overdue, not done', () => {
    expect(milestoneStatus(4, null, 8)).toBe('overdue')
    expect(milestoneStatus(8, null, 8)).toBe('current')
    expect(milestoneStatus(12, null, 8)).toBe('upcoming')
  })

  it('is done once explicitly completed (a past completedAt), and stays done', () => {
    expect(milestoneStatus(4, new Date('2026-06-01'), 8)).toBe('done')
    expect(milestoneStatus(16, new Date(), 8)).toBe('done')
  })
})

describe('toCareCycleDTO', () => {
  const now = new Date('2026-07-23T12:00:00.000Z')
  const cycle = {
    id: 'c1',
    residentId: 'r1',
    cycleNumber: 1,
    status: 'ACTIVE',
    startDate: startForWeek(8, now),
    lengthWeeks: 16,
    milestones: [
      { id: 'm5', week: 16, type: CareMilestoneType.FINAL, completedAt: null },
      { id: 'm1', week: 1, type: CareMilestoneType.INTAKE, completedAt: new Date('2026-05-28') }, // performed
      { id: 'm3', week: 8, type: CareMilestoneType.MIDPOINT, completedAt: null }, // happening now (week0=8)
    ],
  }

  it('derives week, progress and phase from the start date', () => {
    const dto = toCareCycleDTO(cycle, now)
    expect(dto.currentWeek).toBe(8)
    expect(dto.progressPercent).toBe(50)
    expect(dto.weeksRemaining).toBe(8)
    expect(dto.phase.key).toBe('MONITORING')
  })

  it('sorts milestones by week and derives their status (week 1 completed → done)', () => {
    const dto = toCareCycleDTO(cycle, now)
    expect(dto.milestones.map((m) => m.week)).toEqual([1, 8, 16])
    expect(dto.milestones.map((m) => m.status)).toEqual(['done', 'current', 'upcoming'])
  })

  it('marks a passed-but-uncompleted milestone as overdue', () => {
    const skipped = { ...cycle, milestones: [{ id: 'm', week: 4, type: CareMilestoneType.WEEK4_REVIEW, completedAt: null }] }
    expect(toCareCycleDTO(skipped, now).milestones[0]!.status).toBe('overdue')
  })

  it('gates the Week-8 report on reaching week 8 and Week-16 on the full length', () => {
    const dto = toCareCycleDTO(cycle, now)
    expect(dto.reports.w8Ready).toBe(true)
    expect(dto.reports.w16Ready).toBe(false)
  })

  it('carries bilingual labels for phase and milestones', () => {
    const dto = toCareCycleDTO(cycle, now)
    expect(dto.phase.label.es).toBeTruthy()
    expect(dto.phase.label.en).toBeTruthy()
    expect(dto.milestones[0]!.title.es).toBeTruthy()
    expect(dto.milestones[0]!.title.en).toBeTruthy()
  })
})
