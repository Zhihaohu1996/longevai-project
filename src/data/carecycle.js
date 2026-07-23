import { useQuery } from '@tanstack/react-query'
import { api } from '../lib/apiClient'

const EMPTY_ARR = []

/** A resident's active 16-week cycle with the DERIVED view (current week,
 *  phase, milestone status). Returns cycle=null when none is active — a normal
 *  state, not an error. */
export function useResidentCareCycle(residentId) {
  const q = useQuery({
    queryKey: ['carecycle', residentId],
    enabled: !!residentId,
    queryFn: () => api.get(`/residents/${residentId}/carecycle`),
  })
  return { cycle: q.data?.cycle ?? null, isLoading: q.isLoading, isError: q.isError }
}

/** The 4-quadrant evolution report (Physical/Nutritional/Emotional/Clinical vs.
 *  Week-1 baseline), derived server-side from the real assessment/meal/vitals
 *  series inside the active cycle. quadrant=null when no active cycle. */
export function useCareCycleQuadrant(residentId) {
  const q = useQuery({
    queryKey: ['carecycle-quadrant', residentId],
    enabled: !!residentId,
    queryFn: () => api.get(`/residents/${residentId}/carecycle/quadrant`),
  })
  return { quadrant: q.data?.quadrant ?? null, isLoading: q.isLoading, isError: q.isError }
}

/** All active cycles in the org (facility roster). */
export function useCareCycles(enabled = true) {
  const q = useQuery({
    queryKey: ['carecycles'],
    enabled,
    queryFn: () => api.get('/carecycles'),
  })
  return { cycles: q.data?.data ?? EMPTY_ARR, isLoading: q.isLoading, isError: q.isError }
}
