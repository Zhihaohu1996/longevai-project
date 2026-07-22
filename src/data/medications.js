import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '../lib/apiClient'

const EMPTY = []

/** A resident's medications (active by default). Carries the id, so a
 *  prescriber can discontinue a specific one. */
export function useResidentMedications(residentId) {
  const q = useQuery({
    queryKey: ['medications', residentId],
    enabled: !!residentId,
    queryFn: () => api.get(`/residents/${residentId}/medications`),
  })
  return { medications: q.data?.data ?? EMPTY, isLoading: q.isLoading, isError: q.isError }
}

// After a prescription changes, the conflict engine may have raised/cleared
// alerts — refresh the shared alert/overview queries too, and the report.
function invalidateAll(qc, residentId) {
  qc.invalidateQueries({ queryKey: ['medications', residentId] })
  qc.invalidateQueries({ queryKey: ['report', residentId] })
  qc.invalidateQueries({ queryKey: ['alerts'] })
  qc.invalidateQueries({ queryKey: ['overview'] })
}

/** Prescribe a medication (auto-evaluates the rules server-side). */
export function usePrescribeMedication(residentId) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (body) => api.post(`/residents/${residentId}/medications`, body),
    onSuccess: () => invalidateAll(qc, residentId),
  })
}

/** Discontinue a medication. */
export function useDiscontinueMedication(residentId) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id) => api.patch(`/medications/${id}`, { isActive: false }),
    onSuccess: () => invalidateAll(qc, residentId),
  })
}
