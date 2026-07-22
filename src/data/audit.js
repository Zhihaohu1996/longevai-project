import { useQuery } from '@tanstack/react-query'
import { api } from '../lib/apiClient'

const EMPTY = []

/** The append-only, hash-chained audit log (gated to CEO/OWNER server-side). */
export function useAuditLog({ action, entityType, take = 100 } = {}) {
  const p = new URLSearchParams()
  p.set('take', String(take))
  if (action) p.set('action', action)
  if (entityType) p.set('entityType', entityType)
  const q = useQuery({
    queryKey: ['audit', { action: action ?? null, entityType: entityType ?? null, take }],
    queryFn: () => api.get(`/audit?${p.toString()}`),
    retry: false,
  })
  return {
    entries: q.data?.data ?? EMPTY,
    total: q.data?.page?.total ?? 0,
    isLoading: q.isLoading,
    isError: q.isError,
    error: q.error,
  }
}

/** Chain-integrity check — proves the log has not been silently edited. */
export function useAuditIntegrity() {
  const q = useQuery({
    queryKey: ['audit-integrity'],
    queryFn: () => api.get('/audit/integrity'),
    retry: false,
  })
  return { integrity: q.data, isLoading: q.isLoading }
}
