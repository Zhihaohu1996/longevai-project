import { createHash } from 'node:crypto'
import type { AuditAction, Role, Prisma } from '@prisma/client'
import { prisma } from './prisma.js'
import { logger } from './logger.js'

/**
 * Append-only, hash-chained audit log (LFPDPPP / NOM-024 requirement).
 *
 * Each row's hash covers its own content AND the previous row's hash, so
 * deleting or editing history breaks the chain detectably. The application
 * only ever INSERTs here; the runbook grants the DB user INSERT+SELECT on
 * `audit_logs` and withholds UPDATE/DELETE, so this is enforced by the
 * database, not by our good intentions.
 *
 * NEVER put PHI values in `metadata` — field NAMES only, never contents.
 * "changed: [riskLevel, room]" is fine; the old and new values are not.
 */

export interface AuditEntry {
  orgId: string
  action: AuditAction
  entityType: string
  entityId?: string | undefined
  actorUserId?: string | undefined
  actorRole?: Role | undefined
  metadata?: Prisma.InputJsonValue | undefined
  ip?: string | undefined
  userAgent?: string | undefined
}

function computeHash(prevHash: string | null, entry: AuditEntry, at: Date): string {
  const canonical = JSON.stringify({
    prevHash,
    at: at.toISOString(),
    orgId: entry.orgId,
    action: entry.action,
    entityType: entry.entityType,
    entityId: entry.entityId ?? null,
    actorUserId: entry.actorUserId ?? null,
    metadata: entry.metadata ?? null,
  })
  return createHash('sha256').update(canonical).digest('hex')
}

/**
 * Append one entry.
 *
 * KNOWN LIMITATION (accepted for the pilot, hardened in Week 3): two
 * concurrent writers can read the same `prevHash` and fork the chain. The
 * transaction narrows the window but does not close it. The Week-3 fix is a
 * single-writer queue or a row lock on the chain head. A fork is detectable by
 * the verifier below, which is what matters for now.
 */
export async function appendAudit(entry: AuditEntry): Promise<void> {
  const at = new Date()
  try {
    await prisma.$transaction(async (tx) => {
      const prev = await tx.auditLog.findFirst({
        where: { orgId: entry.orgId },
        orderBy: { at: 'desc' },
        select: { hash: true },
      })
      const prevHash = prev?.hash ?? null
      await tx.auditLog.create({
        data: {
          orgId: entry.orgId,
          at,
          action: entry.action,
          entityType: entry.entityType,
          entityId: entry.entityId ?? null,
          actorUserId: entry.actorUserId ?? null,
          actorRole: entry.actorRole ?? null,
          metadata: entry.metadata ?? undefined,
          ip: entry.ip ?? null,
          userAgent: entry.userAgent ?? null,
          prevHash,
          hash: computeHash(prevHash, entry, at),
        },
      })
    })
  } catch (err) {
    // An audit write MUST NOT be silently dropped: if we cannot prove who did
    // what, we are out of compliance. Surface it loudly. Week 3 adds an alert
    // on this log line.
    logger.error({ err, action: entry.action, entityType: entry.entityType }, 'AUDIT WRITE FAILED')
    throw err
  }
}

/**
 * Walk the chain and report the first row whose hash does not match. Used by
 * the Week-3 integrity check (and worth running before any compliance review).
 */
export async function verifyAuditChain(orgId: string): Promise<{ ok: boolean; brokenAtId?: string }> {
  const rows = await prisma.auditLog.findMany({
    where: { orgId },
    orderBy: { at: 'asc' },
  })

  let prevHash: string | null = null
  for (const row of rows) {
    const expected = computeHash(
      prevHash,
      {
        orgId: row.orgId,
        action: row.action,
        entityType: row.entityType,
        entityId: row.entityId ?? undefined,
        actorUserId: row.actorUserId ?? undefined,
        metadata: (row.metadata as Prisma.InputJsonValue) ?? undefined,
      },
      row.at,
    )
    if (row.hash !== expected || row.prevHash !== prevHash) {
      return { ok: false, brokenAtId: row.id }
    }
    prevHash = row.hash
  }
  return { ok: true }
}
