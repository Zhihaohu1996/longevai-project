import { useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '../lib/apiClient'

/** Record (or correct) a meal-adherence entry for a resident. The server
 *  auto-evaluates the conflict rules after the write — low intake is half of the
 *  flagship metformin conflict — so we refresh the alerts list on success. */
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
