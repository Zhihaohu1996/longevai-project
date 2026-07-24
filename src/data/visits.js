import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '../lib/apiClient'

const EMPTY = []

/** A resident's visit requests (with a `conflict` flag vs the therapy agenda). */
export function useResidentVisits(residentId, enabled = true) {
  const q = useQuery({
    queryKey: ['visits', residentId],
    enabled: enabled && !!residentId,
    queryFn: () => api.get(`/residents/${residentId}/visits`),
    refetchInterval: 120000,
  })
  return { visits: q.data?.data ?? EMPTY, isLoading: q.isLoading, isError: q.isError }
}

/** The family requests a visit; refreshes the list on success. */
export function useRequestVisit(residentId) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ requestedAt, familyNote }) => api.post(`/residents/${residentId}/visits`, { requestedAt, familyNote }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['visits', residentId] }),
  })
}
