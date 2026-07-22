import { useEffect } from 'react'
import { useQueryClient } from '@tanstack/react-query'

/**
 * Subscribe to the server's realtime stream (SSE). When an alert is raised
 * anywhere in the care team, refetch the shared alert + overview queries so it
 * surfaces on this panel in ~a second instead of waiting for the 60s poll.
 *
 * The 60s polling in useAlerts/useOverview stays as a safety net: if the stream
 * drops (proxy, sleep, network), the UI is at most one poll behind. EventSource
 * also auto-reconnects on its own, so there's nothing to retry here.
 */
export function useRealtime() {
  const qc = useQueryClient()

  useEffect(() => {
    // Same-origin via the Vite/nginx proxy, so httpOnly auth cookies ride along.
    const es = new EventSource('/api/v1/events', { withCredentials: true })

    const refresh = () => {
      qc.invalidateQueries({ queryKey: ['alerts'] })
      qc.invalidateQueries({ queryKey: ['overview'] })
    }

    es.addEventListener('alerts', refresh)
    // Swallow errors: the browser reconnects automatically; polling covers the gap.
    es.onerror = () => {}

    return () => es.close()
  }, [qc])
}
