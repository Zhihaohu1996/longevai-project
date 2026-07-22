/**
 * Outbox provider — the default mailer until SMTP_URL is configured.
 *
 * Every "sent" report is written to OUTBOX_DIR as a JSON file: a real,
 * inspectable delivery record (the family portal / staff can review exactly
 * what would go out). This is a well-worn dev/staging pattern — a filesystem
 * mail transport — and it makes the "generate → send" buttons genuinely work
 * today. The files live under server/var/ (gitignored, PHI-bearing in prod).
 */
import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises'
import { randomUUID } from 'node:crypto'
import { join, resolve } from 'node:path'
import { env } from '../../config/env.js'
import { logger } from '../logger.js'
import type { DeliveryRecord, MailMessage, MailProvider } from './types.js'

const OUTBOX = resolve(process.cwd(), env.OUTBOX_DIR)

function fileFor(id: string, createdAt: string): string {
  // Timestamp-prefixed so a plain `ls` is chronological; ':' is unsafe on Windows.
  return join(OUTBOX, `${createdAt.replace(/[:.]/g, '-')}__${id}.json`)
}

export class OutboxMailProvider implements MailProvider {
  readonly name = 'outbox' as const

  async send(orgId: string, msg: MailMessage, actorUserId: string | null): Promise<DeliveryRecord> {
    await mkdir(OUTBOX, { recursive: true })
    const id = randomUUID()
    const now = new Date().toISOString()
    const record: DeliveryRecord = {
      id,
      orgId,
      residentId: msg.meta?.residentId ?? null,
      to: msg.to,
      subject: msg.subject,
      status: 'SENT', // written to the outbox = delivered, in dev terms
      provider: 'outbox',
      createdById: actorUserId,
      createdAt: now,
      sentAt: now,
    }
    const path = fileFor(id, now)
    // Persist the full message (with body) for review; the DTO omits the body.
    await writeFile(path, JSON.stringify({ ...record, text: msg.text, meta: msg.meta ?? {} }, null, 2), 'utf8')
    logger.info({ id, to: msg.to, residentId: record.residentId }, 'report written to outbox')
    return { ...record, path }
  }

  async list(orgId: string, residentId?: string): Promise<DeliveryRecord[]> {
    let files: string[]
    try {
      files = await readdir(OUTBOX)
    } catch {
      return [] // outbox never written to yet
    }
    const out: DeliveryRecord[] = []
    for (const f of files) {
      if (!f.endsWith('.json')) continue
      try {
        const raw = JSON.parse(await readFile(join(OUTBOX, f), 'utf8')) as DeliveryRecord & { text?: string }
        if (raw.orgId !== orgId) continue
        if (residentId && raw.residentId !== residentId) continue
        // Never leak the message body in the list DTO.
        const { text: _body, ...rest } = raw
        out.push(rest)
      } catch {
        /* skip a malformed file rather than failing the whole list */
      }
    }
    return out.sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  }
}
