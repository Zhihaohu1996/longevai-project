import { createHash } from 'node:crypto'
import type { AuditAction, Role, Prisma } from '@prisma/client'
import type { FastifyRequest } from 'fastify'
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
  // EVERY persisted column participates: a row where any field — including
  // actorRole, ip or userAgent — is edited after the fact breaks the chain.
  const canonical = JSON.stringify({
    prevHash,
    at: at.toISOString(),
    orgId: entry.orgId,
    action: entry.action,
    entityType: entry.entityType,
    entityId: entry.entityId ?? null,
    actorUserId: entry.actorUserId ?? null,
    actorRole: entry.actorRole ?? null,
    metadata: entry.metadata ?? null,
    ip: entry.ip ?? null,
    userAgent: entry.userAgent ?? null,
  })
  return createHash('sha256').update(canonical).digest('hex')
}

// Single-writer queue: every audit write is chained onto the previous one so
// two concurrent callers can never read the same `prevHash` and fork the chain.
// This closes the concurrency window the transaction alone only narrowed. (For
// a multi-PROCESS deployment this becomes a DB row-lock on the chain head or a
// dedicated writer; within one API process the promise chain is sufficient.)
let writeQueue: Promise<unknown> = Promise.resolve()

async function doAppend(entry: AuditEntry): Promise<void> {
  try {
    await prisma.$transaction(async (tx) => {
      const prev = await tx.auditLog.findFirst({
        where: { orgId: entry.orgId },
        orderBy: { at: 'desc' },
        select: { hash: true, at: true },
      })
      // Strictly-increasing `at`: two writes inside the same millisecond would
      // make the verifier's order-by ambiguous and falsely report a break, so
      // each row is stamped at least 1ms after its predecessor.
      const at = new Date(Math.max(Date.now(), prev ? prev.at.getTime() + 1 : 0))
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
    // what, we are out of compliance. Surface it loudly.
    logger.error({ err, action: entry.action, entityType: entry.entityType }, 'AUDIT WRITE FAILED')
    throw err
  }
}

/** Append one entry. Serialized through the single-writer queue above. */
export async function appendAudit(entry: AuditEntry): Promise<void> {
  const run = writeQueue.then(() => doAppend(entry))
  // Keep the queue alive even if this write rejects (its caller still sees the error).
  writeQueue = run.catch(() => undefined)
  return run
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
        actorRole: row.actorRole ?? undefined,
        metadata: (row.metadata as Prisma.InputJsonValue) ?? undefined,
        ip: row.ip ?? undefined,
        userAgent: row.userAgent ?? undefined,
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

/**
 * appendAudit with the actor/request boilerplate pulled from the request —
 * the standard form for authenticated route handlers (requireAuth guarantees
 * req.user). Keeps 30+ call sites down to the four fields that actually vary.
 */
export async function appendAuditFromReq(
  req: FastifyRequest,
  entry: Pick<AuditEntry, 'action' | 'entityType' | 'entityId' | 'metadata'>,
): Promise<void> {
  const user = req.user!
  await appendAudit({
    orgId: user.orgId,
    actorUserId: user.id,
    actorRole: user.role,
    ip: req.ip,
    userAgent: req.headers['user-agent'],
    ...entry,
  })
}
