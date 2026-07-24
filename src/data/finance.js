import { useQuery } from '@tanstack/react-query'
import { api } from '../lib/apiClient'

const EMPTY = {
  latestMonth: null,
  months: [],
  revenueMix: [],
  costBreakdown: [],
  kpis: { revenue: '0', revenuePrev: '0', marginPct: 0, marginPrevPct: 0, occupancyPct: 0, bedsOccupied: 0, bedsTotal: 0, costPerResidentDay: '0' },
  budgetVsActual: [],
  totalBudget: '0',
  totalActual: '0',
}

/** The derived Financial Control summary — P&L, margin, cost-per-resident,
 *  revenue/cost breakdown and budget-vs-actual variance, from the real ledger. */
export function useFinanceSummary(enabled = true, months = 6) {
  const q = useQuery({
    queryKey: ['finance-summary', months],
    enabled,
    queryFn: () => api.get(`/finance/summary?months=${months}`),
  })
  return { summary: q.data ?? EMPTY, isLoading: q.isLoading, isError: q.isError }
}
