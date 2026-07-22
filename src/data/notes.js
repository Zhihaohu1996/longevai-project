import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '../lib/apiClient'

const EMPTY = []

/** Shared team notes on a resident (newest first). */
export function useResidentNotes(residentId) {
  const q = useQuery({
    queryKey: ['notes', residentId],
    enabled: !!residentId,
    queryFn: () => api.get(`/residents/${residentId}/notes`),
  })
  return { notes: q.data?.data ?? EMPTY, isLoading: q.isLoading, isError: q.isError }
}

/** Append a team note. */
export function useAddNote(residentId) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (body) => api.post(`/residents/${residentId}/notes`, body),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['notes', residentId] }),
  })
}
