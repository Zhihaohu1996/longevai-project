/**
 * Mailer types — the provider-agnostic contract for outbound email.
 *
 * Same shape of idea as the copilot: one message, whichever provider is
 * configured. The OutboxProvider writes the message to disk as an inspectable
 * record (works today, no SMTP); an SmtpProvider sends for real once SMTP_URL is
 * set. Swapping them is a config switch, never a rewrite.
 */

export interface MailMessage {
  to: string
  subject: string
  text: string
  /** Non-PHI tags for the delivery record (residentId, kind, actor…). */
  meta?: Record<string, string>
}

export type DeliveryStatus = 'SENT' | 'QUEUED' | 'FAILED'

/** A persisted delivery record — what the UI lists as "sent history". */
export interface DeliveryRecord {
  id: string
  orgId: string
  residentId: string | null
  to: string
  subject: string
  status: DeliveryStatus
  provider: 'outbox' | 'smtp'
  createdById: string | null
  createdAt: string
  sentAt: string | null
  /** Where the outbox wrote the message (dev only). */
  path?: string
}

export interface MailProvider {
  readonly name: 'outbox' | 'smtp'
  send(orgId: string, msg: MailMessage, actorUserId: string | null): Promise<DeliveryRecord>
  list(orgId: string, residentId?: string): Promise<DeliveryRecord[]>
}
