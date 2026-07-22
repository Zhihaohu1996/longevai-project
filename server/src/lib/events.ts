/**
 * In-process event bus for realtime fan-out (SSE).
 *
 * Deliberately tiny and in-memory: a single API process serves the pilot, so a
 * Node EventEmitter is enough to push "an alert was raised" to every connected
 * browser instantly. When the API scales to multiple processes this is the seam
 * to swap for Redis pub/sub — the publish/subscribe surface stays identical.
 *
 * Events carry NO clinical values — only an org id, the resident id, and a
 * count. Clients react by refetching the (already access-controlled) alert list;
 * the stream itself never becomes a PHI side-channel.
 */
import { EventEmitter } from 'node:events'

export interface AlertsRaisedEvent {
  type: 'alerts'
  orgId: string
  residentId: string
  created: number
}

class Bus extends EventEmitter {}

export const bus = new Bus()
// Each SSE connection adds a listener; a busy facility may have many open.
bus.setMaxListeners(0)

/** Notify subscribers that `created` new alerts were raised for a resident. */
export function publishAlertsRaised(orgId: string, residentId: string, created: number): void {
  if (created <= 0) return
  const event: AlertsRaisedEvent = { type: 'alerts', orgId, residentId, created }
  bus.emit('event', event)
}
