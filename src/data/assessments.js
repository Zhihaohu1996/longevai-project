import { useQuery } from '@tanstack/react-query'
import { api } from '../lib/apiClient'

const EMPTY = []

/** A resident's standardized-scale time series (chronological). Pass a type
 *  (GDS, WHOQOL, BARTHEL, TUG, MMSE, BMI) to get one scale's trajectory. */
export function useResidentAssessments(residentId, type) {
  const q = useQuery({
    queryKey: ['assessments', residentId, type ?? null],
    enabled: !!residentId,
    queryFn: () => api.get(`/residents/${residentId}/assessments${type ? `?type=${type}` : ''}`),
  })
  return { assessments: q.data?.data ?? EMPTY, isLoading: q.isLoading, isError: q.isError }
}

const EMPTY_OBJ = {}

/** Latest score per scale for one resident ({ GDS: row, BARTHEL: row, ... }).
 *  One request (all scales, chronological); grouping happens in queryFn so the
 *  cached object identity is stable. */
export function useLatestAssessments(residentId) {
  const q = useQuery({
    queryKey: ['assessments-latest', residentId],
    enabled: !!residentId,
    queryFn: async () => {
      const res = await api.get(`/residents/${residentId}/assessments?take=200`)
      const latest = {}
      for (const a of res.data) latest[a.type] = a // chronological → last write wins
      return latest
    },
  })
  return { latest: q.data ?? EMPTY_OBJ, isLoading: q.isLoading, isError: q.isError }
}
