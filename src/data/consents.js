import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '../lib/apiClient'

/** Current status of every consent type for a resident (staff-only). */
export function useResidentConsents(residentId) {
  const q = useQuery({
    queryKey: ['consents', residentId],
    enabled: !!residentId,
    queryFn: () => api.get(`/residents/${residentId}/consents`),
    retry: false,
  })
  return { status: q.data?.status ?? null, isLoading: q.isLoading, isError: q.isError }
}

/** Record a granted consent. */
export function useCaptureConsent() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ residentId, ...body }) => api.post(`/residents/${residentId}/consents`, body),
    onSuccess: (_d, v) => qc.invalidateQueries({ queryKey: ['consents', v.residentId] }),
  })
}

/** Withdraw a consent (ARCO). */
export function useRevokeConsent() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id }) => api.patch(`/consents/${id}/revoke`),
    onSuccess: (_d, v) => qc.invalidateQueries({ queryKey: ['consents', v.residentId] }),
  })
}
