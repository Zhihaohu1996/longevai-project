import { useQuery } from '@tanstack/react-query'
import { api } from '../lib/apiClient'

const EMPTY = []

/** The facility's institutional agenda for TODAY — every resident's sessions,
 *  oldest first, with resident name + room (Module 6, coordinator view). */
export function useTodayAgenda(enabled = true) {
  const q = useQuery({
    queryKey: ['sessions-today'],
    enabled,
    queryFn: () => api.get('/sessions/today'),
    refetchInterval: 120000,
  })
  return { sessions: q.data?.data ?? EMPTY, timezone: q.data?.timezone ?? null, isLoading: q.isLoading, isError: q.isError }
}

/** One resident's agenda (yesterday → next N days). */
export function useResidentSessions(residentId, enabled = true, days = 28) {
  const q = useQuery({
    queryKey: ['resident-sessions', residentId, days],
    enabled: enabled && !!residentId,
    queryFn: () => api.get(`/residents/${residentId}/sessions?days=${days}`),
  })
  return { sessions: q.data?.data ?? EMPTY, timezone: q.data?.timezone ?? null, isLoading: q.isLoading, isError: q.isError }
}
