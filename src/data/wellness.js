import { useQuery } from '@tanstack/react-query'
import { api } from '../lib/apiClient'

/** Family-safe wellness summary for a resident (identity, gentle status, recent
 *  vitals, meal adherence, and a count of items the care team is attending). */
export function useResidentWellness(residentId) {
  const q = useQuery({
    queryKey: ['wellness', residentId],
    enabled: !!residentId,
    queryFn: () => api.get(`/residents/${residentId}/wellness`),
    refetchInterval: 60_000,
  })
  return { wellness: q.data, isLoading: q.isLoading, isError: q.isError }
}
