import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '../lib/apiClient'

/** A point-in-time resident report assembled server-side from real data
 *  (vitals, meal intake, medications, active alerts, risk). */
export function useResidentReport(residentId) {
  const q = useQuery({
    queryKey: ['report', residentId],
    enabled: !!residentId,
    queryFn: () => api.get(`/residents/${residentId}/report`),
  })
  return { report: q.data, isLoading: q.isLoading, isError: q.isError, error: q.error }
}

/** Past family deliveries for a resident (what was sent, when, to whom). */
export function useReportDeliveries(residentId) {
  const q = useQuery({
    queryKey: ['report-deliveries', residentId],
    enabled: !!residentId,
    queryFn: () => api.get(`/residents/${residentId}/report/deliveries`),
  })
  return {
    deliveries: q.data?.deliveries ?? [],
    provider: q.data?.provider ?? 'outbox',
    isLoading: q.isLoading,
  }
}

/** Send a family-safe wellbeing summary to the resident's relatives. Writes to
 *  the server outbox until SMTP is configured. Refreshes the delivery history. */
export function useSendReport(residentId) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (payload = {}) => api.post(`/residents/${residentId}/report/send`, payload),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['report-deliveries', residentId] }),
  })
}
