import { FinanceKind, FinanceCategory } from '@prisma/client'
import { sumCentavos } from '../../lib/money.js'

/**
 * Finance summary — the Financial Control dashboard's P&L, margin,
 * cost-per-resident, revenue/cost breakdown and budget-vs-actual variance, all
 * DERIVED by aggregating ledger entries. Pure over plain rows (money as BigInt
 * centavos), so the arithmetic is unit-testable without a DB. All centavos are
 * serialized to decimal STRINGS at the route edge (BigInt is not JSON-safe).
 */

export const REVENUE_CATEGORIES: FinanceCategory[] = [
  FinanceCategory.RESIDENT_FEES,
  FinanceCategory.SUBSIDIES,
  FinanceCategory.ACTIVITIES,
  FinanceCategory.OTHER_REVENUE,
]
export const EXPENSE_CATEGORIES: FinanceCategory[] = [
  FinanceCategory.CLINICAL,
  FinanceCategory.NUTRITION,
  FinanceCategory.THERAPY,
  FinanceCategory.ADMIN,
  FinanceCategory.FACILITIES,
]

// Budget-variance status. Leadership reds a department ONLY when it is OVER
// budget by >5% ("Variance highlighted in RED if >5% over budget"); spending
// UNDER budget is never escalated. The >3% WATCH is our own early-warning tier
// (leadership pins only the >5% red line), applied to the over-budget direction.
export function varianceStatus(variancePct: number): 'NORMAL' | 'WATCH' | 'ALERT' {
  if (variancePct > 5) return 'ALERT'
  if (variancePct > 3) return 'WATCH'
  return 'NORMAL'
}

export type EntryRow = { periodMonth: Date; kind: FinanceKind; category: FinanceCategory; amountCentavos: bigint }
export type BudgetRow = { periodMonth: Date; department: FinanceCategory; amountCentavos: bigint }
export type PeriodRow = { periodMonth: Date; bedsTotal: number; bedsOccupied: number; closedAt?: Date | null }

const monthKey = (d: Date) => `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`
const daysInMonth = (d: Date) => new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate()
// Round to 1 decimal for percentages.
const pct1 = (n: number) => Math.round(n * 10) / 10
// Ratio of two centavo amounts as a percentage (denominator 0 → 0).
const ratioPct = (num: bigint, den: bigint) => (den === 0n ? 0 : pct1((Number(num) / Number(den)) * 100))

export type MonthPnl = {
  month: string
  revenueCentavos: bigint
  expenseCentavos: bigint
  profitCentavos: bigint
  marginPct: number
  byCategory: Record<string, bigint> // expense category → centavos
}

export type BreakdownItem = { category: FinanceCategory; amountCentavos: bigint; pct: number }

export type BudgetVariance = {
  department: FinanceCategory
  budgetCentavos: bigint
  actualCentavos: bigint
  // null when there is spend but NO budget baseline — variance is undefined
  // (effectively over-budget), rendered as "sin presupuesto" / ALERT, never 0%.
  variancePct: number | null
  status: 'NORMAL' | 'WATCH' | 'ALERT'
}

export type FinanceSummary = {
  months: MonthPnl[]
  latestMonth: string | null
  revenueMix: BreakdownItem[] // latest month, revenue side
  costBreakdown: BreakdownItem[] // latest month, expense side
  kpis: {
    revenueCentavos: bigint
    revenuePrevCentavos: bigint
    marginPct: number
    marginPrevPct: number
    occupancyPct: number
    bedsOccupied: number
    bedsTotal: number
    costPerResidentDayCentavos: bigint // latest month total expense / (bedsOccupied × days)
  }
  budgetVsActual: BudgetVariance[] // latest month
  totalBudgetCentavos: bigint
  totalActualCentavos: bigint
  closedMonths: string[] // monthKeys whose period is month-end closed (locked)
}

/** Aggregate ledger entries + budgets + occupancy into the dashboard summary. */
export function buildFinanceSummary(entries: EntryRow[], budgets: BudgetRow[], periods: PeriodRow[]): FinanceSummary {
  // Group entries by month.
  const byMonth = new Map<string, { date: Date; entries: EntryRow[] }>()
  for (const e of entries) {
    const k = monthKey(e.periodMonth)
    if (!byMonth.has(k)) byMonth.set(k, { date: e.periodMonth, entries: [] })
    byMonth.get(k)!.entries.push(e)
  }

  const months: MonthPnl[] = [...byMonth.entries()]
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([month, { entries: es }]) => {
      const revenue = sumCentavos(es.filter((e) => e.kind === FinanceKind.REVENUE).map((e) => e.amountCentavos))
      const expense = sumCentavos(es.filter((e) => e.kind === FinanceKind.EXPENSE).map((e) => e.amountCentavos))
      const byCategory: Record<string, bigint> = {}
      for (const cat of EXPENSE_CATEGORIES) {
        byCategory[cat] = sumCentavos(es.filter((e) => e.kind === FinanceKind.EXPENSE && e.category === cat).map((e) => e.amountCentavos))
      }
      const profit = revenue - expense
      return { month, revenueCentavos: revenue, expenseCentavos: expense, profitCentavos: profit, marginPct: ratioPct(profit, revenue), byCategory }
    })

  const latest = months[months.length - 1] ?? null
  const prev = months.length >= 2 ? months[months.length - 2]! : null
  const latestKey = latest?.month ?? null

  // Revenue mix + cost breakdown for the latest month.
  const latestEntries = latestKey ? byMonth.get(latestKey)!.entries : []
  const catSum = (kind: FinanceKind, cats: FinanceCategory[]): BreakdownItem[] => {
    const total = sumCentavos(latestEntries.filter((e) => e.kind === kind).map((e) => e.amountCentavos))
    return cats
      .map((category) => {
        const amt = sumCentavos(latestEntries.filter((e) => e.kind === kind && e.category === category).map((e) => e.amountCentavos))
        return { category, amountCentavos: amt, pct: ratioPct(amt, total) }
      })
      .filter((i) => i.amountCentavos > 0n)
      .sort((a, b) => Number(b.amountCentavos - a.amountCentavos))
  }
  const revenueMix = latest ? catSum(FinanceKind.REVENUE, REVENUE_CATEGORIES) : []
  const costBreakdown = latest ? catSum(FinanceKind.EXPENSE, EXPENSE_CATEGORIES) : []

  // Occupancy + cost-per-resident-day for the latest month.
  const latestPeriod = latestKey ? periods.find((p) => monthKey(p.periodMonth) === latestKey) ?? null : null
  const bedsTotal = latestPeriod?.bedsTotal ?? 0
  const bedsOccupied = latestPeriod?.bedsOccupied ?? 0
  const occupancyPct = bedsTotal > 0 ? pct1((bedsOccupied / bedsTotal) * 100) : 0
  const residentDays = latest && latestPeriod ? bedsOccupied * daysInMonth(latestPeriod.periodMonth) : 0
  const costPerResidentDayCentavos = latest && residentDays > 0 ? latest.expenseCentavos / BigInt(residentDays) : 0n

  // Budget vs actual (latest month, per department).
  const latestBudgets = latestKey ? budgets.filter((b) => monthKey(b.periodMonth) === latestKey) : []
  const budgetVsActual: BudgetVariance[] = EXPENSE_CATEGORIES.map((department): BudgetVariance => {
    const budgetCentavos = sumCentavos(latestBudgets.filter((b) => b.department === department).map((b) => b.amountCentavos))
    const actualCentavos = latest?.byCategory[department] ?? 0n
    // Spend with no budget baseline is unbudgeted, not on-target: flag ALERT and
    // report variance as null (N/A) rather than a misleading 0% NORMAL green.
    if (budgetCentavos === 0n) {
      return { department, budgetCentavos, actualCentavos, variancePct: null, status: 'ALERT' }
    }
    const variancePct = pct1(((Number(actualCentavos) - Number(budgetCentavos)) / Number(budgetCentavos)) * 100)
    return { department, budgetCentavos, actualCentavos, variancePct, status: varianceStatus(variancePct) }
  }).filter((b) => b.budgetCentavos > 0n || b.actualCentavos > 0n)

  return {
    months,
    latestMonth: latestKey,
    revenueMix,
    costBreakdown,
    kpis: {
      revenueCentavos: latest?.revenueCentavos ?? 0n,
      revenuePrevCentavos: prev?.revenueCentavos ?? 0n,
      marginPct: latest?.marginPct ?? 0,
      marginPrevPct: prev?.marginPct ?? 0,
      occupancyPct,
      bedsOccupied,
      bedsTotal,
      costPerResidentDayCentavos,
    },
    budgetVsActual,
    totalBudgetCentavos: sumCentavos(budgetVsActual.map((b) => b.budgetCentavos)),
    totalActualCentavos: sumCentavos(budgetVsActual.map((b) => b.actualCentavos)),
    closedMonths: periods.filter((p) => p.closedAt != null).map((p) => monthKey(p.periodMonth)).sort(),
  }
}
