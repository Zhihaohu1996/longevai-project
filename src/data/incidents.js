import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '../lib/apiClient'

const EMPTY = []

/** Live safety incidents (falls, med errors, behavioral…). Defaults to the
 *  unresolved queue; pass a status to filter. */
export function useIncidents({ status, enabled = true } = {}) {
  const qs = status ? `?status=${status}` : ''
  const q = useQuery({
    queryKey: ['incidents', status ?? null],
    queryFn: () => api.get(`/incidents${qs}`),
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

/** Report a new incident for a resident. */
export function useReportIncident() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ residentId, ...body }) => api.post(`/residents/${residentId}/incidents`, body),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['incidents'] }),
  })
}

/** Move an incident along its lifecycle (review / resolve). */
export function useUpdateIncident() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, ...body }) => api.patch(`/incidents/${id}`, body),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['incidents'] }),
  })
}
