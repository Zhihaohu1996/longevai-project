import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '../lib/apiClient'

/** Record (or correct) a meal-adherence entry for a resident. The server
 *  auto-evaluates the conflict rules after the write — low intake is half of the
 *  flagship metformin conflict — so we refresh the alerts list on success. */
const EMPTY = []

/** A resident's tray-adherence entries (one row per meal per day). Feeds the
 *  weekly average MED-06 turns into a traffic light, and F-02's Bloque 1. */
export function useMealAdherence(residentId, enabled = true) {
  const q = useQuery({
    queryKey: ['meal-adherence', residentId],
    enabled: enabled && !!residentId,
    queryFn: () => api.get(`/residents/${residentId}/meal-adherence`),
  })
  return { entries: q.data?.data ?? EMPTY, isLoading: q.isLoading, isError: q.isError }
}

export function useRecordMealAdherence(residentId) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (payload) => api.post(`/residents/${residentId}/meal-adherence`, payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['meal-adherence', residentId] })
      qc.invalidateQueries({ queryKey: ['alerts'] })
      qc.invalidateQueries({ queryKey: ['overview'] })
    },
  })
}
