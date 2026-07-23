import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '../lib/apiClient'

// Stable empty references so a loading render doesn't churn effect deps.
const EMPTY_ARR = []
const EMPTY_OBJ = {}

// Map the API resident (enum codes) to the shape the Nursing UI expects.
// This is where the "drift" gets fixed: every screen now derives from ONE
// server record instead of its own local copy.
const STATUS_BY_RISK = { GREEN: 'stable', YELLOW: 'attention', RED: 'critical' }

function ageFrom(birthDate) {
  // birthDate is a date-only column serialized as UTC midnight — read it with
  // UTC getters or the age flips a day early in UTC-negative timezones.
  const b = new Date(birthDate)
  const now = new Date()
  let age = now.getFullYear() - b.getUTCFullYear()
  const m = now.getMonth() - b.getUTCMonth()
  if (m < 0 || (m === 0 && now.getDate() < b.getUTCDate())) age -= 1
  return age
}

export function mapResident(r) {
  return {
    id: r.id,
    name: `${r.firstName} ${r.lastName}`,
    firstName: r.firstName,
    room: r.room ?? '—',
    age: ageFrom(r.birthDate),
    riskLevel: r.riskLevel,
    status: STATUS_BY_RISK[r.riskLevel] ?? 'stable',
    isSynthetic: r.isSynthetic,
  }
}

/** All residents in the org (mapped). Mapping happens in queryFn so the cached
 *  array identity is stable across renders. */
export function useResidents() {
  const q = useQuery({
    queryKey: ['residents'],
    queryFn: async () => {
      const res = await api.get('/residents?take=200')
      return res.data.map(mapResident)
    },
  })
  return {
    residents: q.data ?? EMPTY_ARR,
    isLoading: q.isLoading,
    isError: q.isError,
    error: q.error,
  }
}

/** Latest reading per vital type for one resident. The vitals list comes back
 *  newest-first, so the first row seen for a type is the latest. */
export function useLatestVitals(residentId) {
  const q = useQuery({
    queryKey: ['vitals-latest', residentId],
    enabled: !!residentId,
    queryFn: async () => {
      const res = await api.get(`/residents/${residentId}/vitals?take=60`)
      const latest = {}
      for (const v of res.data) {
        if (!latest[v.type]) latest[v.type] = v
      }
      return latest
    },
  })
  return {
    latest: q.data ?? EMPTY_OBJ,
    isLoading: q.isLoading,
    isError: q.isError,
  }
}

// The types the trend panels chart. Fetched one request per type so the
// newest-N window never mixes types — a single shared window silently
// shrinks below 30 days once real recording accumulates.
const SERIES_TYPES = ['BP_SYSTOLIC', 'BP_DIASTOLIC', 'GLUCOSE', 'SPO2', 'HEART_RATE']

/** Full vitals history for one resident, grouped chronologically per type —
 *  the series behind trend charts (BP, glucose). Grouping happens in queryFn
 *  so the cached object identity is stable across renders. */
export function useVitalSeries(residentId) {
  const q = useQuery({
    queryKey: ['vitals-series', residentId],
    enabled: !!residentId,
    queryFn: async () => {
      const pages = await Promise.all(
        SERIES_TYPES.map((type) => api.get(`/residents/${residentId}/vitals?type=${type}&take=90`)),
      )
      const byType = {}
      SERIES_TYPES.forEach((type, i) => {
        // API returns newest-first; charts want chronological.
        byType[type] = pages[i].data.slice().reverse()
      })
      return byType
    },
  })
  return {
    byType: q.data ?? EMPTY_OBJ,
    isLoading: q.isLoading,
    isError: q.isError,
  }
}

/** Record a vital for a resident. On success the latest-vitals panel refreshes
 *  (query invalidation) so the new reading shows immediately. */
export function useRecordVital(residentId) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (payload) => api.post(`/residents/${residentId}/vitals`, payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['vitals-latest', residentId] })
      // The server auto-evaluates conflict rules after a vital write, so a new
      // reading can raise an alert (e.g. hypoglycemia). Refresh the alerts list
      // and the facility overview so they show up immediately.
      qc.invalidateQueries({ queryKey: ['alerts'] })
      qc.invalidateQueries({ queryKey: ['overview'] })
    },
  })
}
