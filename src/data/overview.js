import { useQuery } from '@tanstack/react-query'
import { api } from '../lib/apiClient'

const EMPTY = {
  residents: { total: 0, byRisk: { GREEN: 0, YELLOW: 0, RED: 0 } },
  alerts: { active: 0, bySeverity: { CRITICAL: 0, WARNING: 0, INFO: 0 } },
  attention: [],
}

/** Facility-wide "who needs attention now" summary, aggregated server-side from
 *  real residents + alerts. Kept in sync by mutations that change alerts (they
 *  invalidate ['overview']); also self-refreshes on an interval. */
export function useOverview() {
  const q = useQuery({
    queryKey: ['overview'],
    queryFn: () => api.get('/overview'),
    refetchInterval: 60_000,
  })
  return {
    overview: q.data ?? EMPTY,
    isLoading: q.isLoading,
    isError: q.isError,
  }
}
