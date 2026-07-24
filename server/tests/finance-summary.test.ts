import { describe, it, expect } from 'vitest'
import { FinanceKind, FinanceCategory } from '@prisma/client'
import { buildFinanceSummary, varianceStatus, type EntryRow, type BudgetRow, type PeriodRow } from '../src/modules/finance/summary.js'

/**
 * The finance summary is pure BigInt-centavos arithmetic — these tests pin the
 * P&L roll-up, margin, revenue/cost breakdown, occupancy, cost-per-resident and
 * the budget-variance bands the dashboard depends on.
 */

const M = (ym: string) => new Date(`${ym}-01T00:00:00.000Z`)
const rev = (m: string, cat: FinanceCategory, c: bigint): EntryRow => ({ periodMonth: M(m), kind: FinanceKind.REVENUE, category: cat, amountCentavos: c })
const exp = (m: string, cat: FinanceCategory, c: bigint): EntryRow => ({ periodMonth: M(m), kind: FinanceKind.EXPENSE, category: cat, amountCentavos: c })

describe('varianceStatus bands', () => {
  it('escalates ONLY over-budget: WATCH >3%, ALERT >5%; under-budget stays NORMAL', () => {
    expect(varianceStatus(2.5)).toBe('NORMAL')
    expect(varianceStatus(4.5)).toBe('WATCH')
    expect(varianceStatus(5)).toBe('WATCH')
    expect(varianceStatus(5.1)).toBe('ALERT')
    // Under budget is never red/amber — leadership reds only >5% OVER budget.
    expect(varianceStatus(-3)).toBe('NORMAL')
    expect(varianceStatus(-9)).toBe('NORMAL')
  })
})

describe('buildFinanceSummary', () => {
  // Two months. Latest (Feb): revenue 200 (fees 168 + subsidies 32), expense
  // 174 (clinical 68 + nutrition 30 + therapy 24 + admin 33 + facilities 19).
  const entries: EntryRow[] = [
    rev('2026-01', FinanceCategory.RESIDENT_FEES, 160_00n),
    exp('2026-01', FinanceCategory.CLINICAL, 66_00n),
    rev('2026-02', FinanceCategory.RESIDENT_FEES, 168_00n),
    rev('2026-02', FinanceCategory.SUBSIDIES, 32_00n),
    exp('2026-02', FinanceCategory.CLINICAL, 68_00n),
    exp('2026-02', FinanceCategory.NUTRITION, 30_00n),
    exp('2026-02', FinanceCategory.THERAPY, 24_00n),
    exp('2026-02', FinanceCategory.ADMIN, 33_00n),
    exp('2026-02', FinanceCategory.FACILITIES, 19_00n),
  ]
  const budgets: BudgetRow[] = [
    { periodMonth: M('2026-02'), department: FinanceCategory.CLINICAL, amountCentavos: 67_00n }, // actual 68 → +1.5%
    { periodMonth: M('2026-02'), department: FinanceCategory.NUTRITION, amountCentavos: 29_00n }, // actual 30 → +3.4% WATCH
    { periodMonth: M('2026-02'), department: FinanceCategory.FACILITIES, amountCentavos: 17_00n }, // actual 19 → +11.8% ALERT
  ]
  const periods: PeriodRow[] = [{ periodMonth: M('2026-02'), bedsTotal: 40, bedsOccupied: 37 }]
  const s = buildFinanceSummary(entries, budgets, periods)

  it('rolls up the P&L per month, newest last', () => {
    expect(s.months.map((m) => m.month)).toEqual(['2026-01', '2026-02'])
    const feb = s.months[1]!
    expect(feb.revenueCentavos).toBe(200_00n)
    expect(feb.expenseCentavos).toBe(174_00n)
    expect(feb.profitCentavos).toBe(26_00n)
    expect(feb.marginPct).toBe(13) // 26/200 = 13.0%
    expect(feb.byCategory[FinanceCategory.CLINICAL]).toBe(68_00n)
  })

  it('computes latest-month KPIs incl. prior-month deltas and occupancy', () => {
    expect(s.kpis.revenueCentavos).toBe(200_00n)
    expect(s.kpis.revenuePrevCentavos).toBe(160_00n)
    expect(s.kpis.occupancyPct).toBe(92.5) // 37/40
    // cost/resident/day = 174_00 centavos / (37 beds × 28 days) = 17400/1036 = 16 centavos (floored)
    expect(s.kpis.costPerResidentDayCentavos).toBe(174_00n / BigInt(37 * 28))
  })

  it('builds the revenue mix + cost breakdown for the latest month, sorted desc', () => {
    expect(s.revenueMix[0]!.category).toBe(FinanceCategory.RESIDENT_FEES)
    expect(s.revenueMix[0]!.pct).toBe(84) // 168/200
    expect(s.costBreakdown[0]!.category).toBe(FinanceCategory.CLINICAL) // biggest expense
    expect(s.costBreakdown.reduce((a, b) => a + b.amountCentavos, 0n)).toBe(174_00n)
  })

  it('flags budget variance with the correct status band', () => {
    const byDept = Object.fromEntries(s.budgetVsActual.map((b) => [b.department, b]))
    expect(byDept[FinanceCategory.CLINICAL]!.status).toBe('NORMAL') // +1.5%
    expect(byDept[FinanceCategory.NUTRITION]!.status).toBe('WATCH') // +3.4%
    expect(byDept[FinanceCategory.FACILITIES]!.status).toBe('ALERT') // +11.8%
    expect(byDept[FinanceCategory.CLINICAL]!.variancePct).toBe(1.5)
  })

  it('flags spend with no budget as ALERT / null variance, never NORMAL 0%', () => {
    const byDept = Object.fromEntries(s.budgetVsActual.map((b) => [b.department, b]))
    // THERAPY (24) and ADMIN (33) have actual spend but no budget row → unbudgeted.
    for (const dept of [FinanceCategory.THERAPY, FinanceCategory.ADMIN]) {
      expect(byDept[dept]!.actualCentavos).toBeGreaterThan(0n)
      expect(byDept[dept]!.budgetCentavos).toBe(0n)
      expect(byDept[dept]!.variancePct).toBeNull() // N/A, not a misleading 0%
      expect(byDept[dept]!.status).toBe('ALERT')
    }
  })

  it('is empty-safe', () => {
    const empty = buildFinanceSummary([], [], [])
    expect(empty.months).toEqual([])
    expect(empty.latestMonth).toBeNull()
    expect(empty.kpis.revenueCentavos).toBe(0n)
  })
})
