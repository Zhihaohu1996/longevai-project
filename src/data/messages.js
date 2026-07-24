import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '../lib/apiClient'

const EMPTY = []

/** A resident's family ↔ care-team message thread + the SLA "pending since". */
export function useResidentMessages(residentId, enabled = true) {
  const q = useQuery({
    queryKey: ['messages', residentId],
    enabled: enabled && !!residentId,
    queryFn: () => api.get(`/residents/${residentId}/messages`),
    refetchInterval: 120000,
  })
  return {
    messages: q.data?.data ?? EMPTY,
    pendingReplySince: q.data?.pendingReplySince ?? null,
    isLoading: q.isLoading,
    isError: q.isError,
  }
}

/** Post a message / reply; refreshes the thread on success. */
export function useSendMessage(residentId) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ category, body }) => api.post(`/residents/${residentId}/messages`, { category, body }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['messages', residentId] }),
  })
}
