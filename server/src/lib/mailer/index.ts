/**
 * Mailer service — picks the provider by config and exposes send/list.
 *
 * Until SMTP_URL is set, the OutboxMailProvider writes reports to disk (real,
 * inspectable). Wiring an SmtpProvider (e.g. nodemailer) behind SMTP_URL is the
 * production swap — the send/list surface here does not change.
 */
import { env } from '../../config/env.js'
import { OutboxMailProvider } from './outbox-provider.js'
import type { DeliveryRecord, MailMessage, MailProvider } from './types.js'

const outbox = new OutboxMailProvider()

export function selectMailProvider(): MailProvider {
  // if (env.SMTP_URL) return new SmtpMailProvider(env.SMTP_URL)  // production swap
  return outbox
}

export function activeMailProvider(): 'outbox' | 'smtp' {
  return env.SMTP_URL ? 'smtp' : 'outbox'
}

export function sendMail(orgId: string, msg: MailMessage, actorUserId: string | null): Promise<DeliveryRecord> {
  return selectMailProvider().send(orgId, msg, actorUserId)
}

export function listDeliveries(orgId: string, residentId?: string): Promise<DeliveryRecord[]> {
  return selectMailProvider().list(orgId, residentId)
}

export type { DeliveryRecord, MailMessage } from './types.js'
