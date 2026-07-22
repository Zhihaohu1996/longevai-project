import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify'
import { requireAuth, requirePermission } from '../rbac/guard.js'
import { bus, type AlertsRaisedEvent } from '../../lib/events.js'

/**
 * Realtime stream (Server-Sent Events) — the transport that makes cross-role
 * coordination feel live: a conflict raised by Nursing appears on the Geriatra's
 * panel in ~a second, not after the 60s poll.
 *
 * SSE (not WebSocket) on purpose: it's one-way (server → client), rides plain
 * HTTP/cookies with zero handshake, and auto-reconnects in the browser. Each
 * client is filtered to its own org; the event carries no clinical values, so
 * the client just refetches the already access-controlled alert list.
 *
 * nginx note: the `X-Accel-Buffering: no` header disables proxy buffering so
 * events aren't held back; add `proxy_buffering off;` on this location too.
 */

const HEARTBEAT_MS = 25_000

export async function realtimeRoutes(app: FastifyInstance): Promise<void> {
  // alert:read matches what the stream announces (alert activity): FAMILY,
  // RESIDENT and CHEF never learn that some resident somewhere raised an alert.
  app.get('/events', { preHandler: [requireAuth, requirePermission('alert:read')] }, (req: FastifyRequest, reply: FastifyReply) => {
    const orgId = req.user!.orgId

    // Take over the socket — Fastify will not try to send its own response.
    reply.hijack()
    const res = reply.raw

    res.writeHead(200, {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
      'X-Accel-Buffering': 'no',
    })
    // Tell the browser to wait 5s before reconnecting, and confirm we're live.
    res.write('retry: 5000\n\n')
    res.write('event: ready\ndata: {"ok":true}\n\n')

    const onEvent = (e: AlertsRaisedEvent) => {
      if (e.orgId !== orgId) return // never leak another org's activity
      res.write(`event: ${e.type}\ndata: ${JSON.stringify({ residentId: e.residentId, created: e.created })}\n\n`)
    }
    bus.on('event', onEvent)

    // Comment-only heartbeat keeps intermediaries from closing an idle stream.
    const heartbeat = setInterval(() => res.write(': ping\n\n'), HEARTBEAT_MS)

    const cleanup = () => {
      clearInterval(heartbeat)
      bus.off('event', onEvent)
    }
    req.raw.on('close', cleanup)
    req.raw.on('error', cleanup)
  })
}
