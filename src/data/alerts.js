import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '../lib/apiClient'

// Stable empty reference so a loading render doesn't churn consumers.
const EMPTY_ARR = []

/** Live cross-role alerts. The same list the geriatrician and CEO see — a
 *  conflict raised anywhere in the care team surfaces here. */
export function useAlerts({ status, severity } = {}) {
  const params = new URLSearchParams()
  if (status) params.set('status', status)
  if (severity) params.set('severity', severity)
  const qs = params.toString()

  const q = useQuery({
    queryKey: ['alerts', { status: status ?? null, severity: severity ?? null }],
    queryFn: async () => {
      const res = await api.get(`/alerts${qs ? `?${qs}` : ''}`)
      return res.data
    },
    // Alerts are time-sensitive (72h SLA); keep them reasonably fresh.
    refetchInterval: 60_000,
  })

  return {
    alerts: q.data ?? EMPTY_ARR,
    isLoading: q.isLoading,
    isError: q.isError,
    error: q.error,
  }
}

/** Acknowledge / resolve / dismiss one alert. Refreshes every alert list. */
export function useAcknowledgeAlert() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, status }) => api.patch(`/alerts/${id}`, { status }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['alerts'] })
      qc.invalidateQueries({ queryKey: ['overview'] })
    },
  })
}

/** Run the conflict-detection rules for one resident. Any new alert it raises
 *  shows up in the shared list on success. */
export function useEvaluateResident() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (residentId) => api.post(`/residents/${residentId}/alerts/evaluate`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['alerts'] })
      qc.invalidateQueries({ queryKey: ['overview'] })
    },
  })
}
