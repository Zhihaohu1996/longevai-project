import { useQuery } from '@tanstack/react-query'
import { api } from '../lib/apiClient'

const EMPTY = []

/** A resident's team-curated moments gallery (newest first). */
export function useResidentMedia(residentId, enabled = true) {
  const q = useQuery({
    queryKey: ['media', residentId],
    enabled: enabled && !!residentId,
    queryFn: () => api.get(`/residents/${residentId}/media`),
    refetchInterval: 300000,
  })
  return { moments: q.data?.data ?? EMPTY, isLoading: q.isLoading, isError: q.isError }
}
