import { useQuery } from '@tanstack/react-query'
import { api } from '../lib/apiClient'

const EMPTY = []

/** Live safety incidents (falls, med errors, behavioral…). Defaults to the
 *  unresolved queue; pass a status to filter, or a residentId to scope
 *  SERVER-side (the org list is paginated, so a client-side filter of it can
 *  silently miss a resident's incidents once the facility scales). */
export function useIncidents({ status, residentId, enabled = true } = {}) {
  const params = new URLSearchParams()
  if (status) params.set('status', status)
  if (residentId) params.set('residentId', residentId)
  const qs = params.toString()
  const q = useQuery({
    queryKey: ['incidents', { status: status ?? null, residentId: residentId ?? null }],
    queryFn: () => api.get(`/incidents${qs ? `?${qs}` : ''}`),
    refetchInterval: 60_000,
    enabled, // no polling when the screen is on mock/demo mode
  })
  return {
    incidents: q.data?.data ?? EMPTY,
    total: q.data?.page?.total ?? 0,
    isLoading: q.isLoading,
    isError: q.isError,
  }
}
