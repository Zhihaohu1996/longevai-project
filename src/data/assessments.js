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
