import { useQuery } from '@tanstack/react-query'
import { api } from '../lib/apiClient'

/** A point-in-time resident report assembled server-side from real data
 *  (vitals, meal intake, medications, active alerts, risk). */
export function useResidentReport(residentId) {
  const q = useQuery({
    queryKey: ['report', residentId],
    enabled: !!residentId,
    queryFn: () => api.get(`/residents/${residentId}/report`),
  })
  return { report: q.data, isLoading: q.isLoading, isError: q.isError, error: q.error }
}
