import { useEffect } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { api } from '../lib/apiClient'

/**
 * Subscribe to the server's realtime stream (SSE). When an alert is raised
 * anywhere in the care team, refetch the shared alert + overview queries so it
 * surfaces on this panel in ~a second instead of waiting for the 60s poll.
 *
 * `enabled` mirrors the server's alert:read gate — roles without it (family,
 * patient portals) never open the stream.
 *
 * Resilience: EventSource auto-reconnects on network blips, but PERMANENTLY
 * closes on an HTTP error — which is exactly what happens when the 15-minute
 * access token expires. On a closed stream we refresh the session and open a
 * new EventSource; the 60s polling remains the last-resort safety net.
 */
export function useRealtime(enabled = true) {
  const qc = useQueryClient()

  useEffect(() => {
    if (!enabled) return undefined

    let es = null
    let retryTimer = null
    let disposed = false

    const refresh = () => {
      qc.invalidateQueries({ queryKey: ['alerts'] })
      qc.invalidateQueries({ queryKey: ['overview'] })
    }

    const connect = () => {
      if (disposed) return
      // Same-origin via the Vite/nginx proxy, so httpOnly auth cookies ride along.
      es = new EventSource('/api/v1/events', { withCredentials: true })
      es.addEventListener('alerts', refresh)
      es.onerror = () => {
        // CONNECTING = browser is already retrying on its own; leave it alone.
        if (disposed || es.readyState !== EventSource.CLOSED) return
        es.close()
        // Likely an expired access token: refresh the session, then reopen.
        retryTimer = setTimeout(async () => {
          try {
            await api.post('/auth/refresh')
          } catch {
            /* not signed in anymore — polling (and the router) take over */
          }
          connect()
        }, 5_000)
      }
    }

    connect()
    return () => {
      disposed = true
      if (retryTimer) clearTimeout(retryTimer)
      es?.close()
    }
  }, [qc, enabled])
}
