/**
 * Mailer service — picks the provider by config and exposes send/list.
 *
 * Until SMTP_URL is set, the OutboxMailProvider writes reports to disk (real,
 * inspectable). Wiring an SmtpProvider (e.g. nodemailer) behind SMTP_URL is the
 * production swap — the send/list surface here does not change.
 */
import { env } from '../../config/env.js'
import { logger } from '../logger.js'
import { OutboxMailProvider } from './outbox-provider.js'
import type { DeliveryRecord, MailMessage, MailProvider } from './types.js'

const outbox = new OutboxMailProvider()

// Setting SMTP_URL must never SILENTLY change nothing: until the SMTP
// transport lands, say so loudly at boot instead of reporting a transport
// that does not exist.
if (env.SMTP_URL) {
  logger.warn('SMTP_URL is set but the SMTP transport is not implemented yet — mail still goes to the outbox directory')
}

export function selectMailProvider(): MailProvider {
  // if (env.SMTP_URL) return new SmtpMailProvider(env.SMTP_URL)  // production swap
  return outbox
}

/** The provider that will ACTUALLY handle a send — never claims 'smtp' while
 *  the implementation is an outbox write. */
export function activeMailProvider(): 'outbox' | 'smtp' {
  return selectMailProvider().name
}

export function sendMail(orgId: string, msg: MailMessage, actorUserId: string | null): Promise<DeliveryRecord> {
  return selectMailProvider().send(orgId, msg, actorUserId)
}

export function listDeliveries(orgId: string, residentId?: string): Promise<DeliveryRecord[]> {
  return selectMailProvider().list(orgId, residentId)
}

export type { DeliveryRecord, MailMessage } from './types.js'
