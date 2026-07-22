import type { FastifyInstance } from 'fastify'
import { z } from 'zod'
import { AuditAction, Prisma } from '@prisma/client'
import { prisma } from '../../lib/prisma.js'
import { verifyAuditChain } from '../../lib/audit.js'
import { PageQuery, paginated } from '../../lib/pagination.js'
import { requireAuth, requirePermission } from '../rbac/guard.js'

/**
 * Audit viewer — makes the append-only, hash-chained log reviewable (a
 * LFPDPPP / NOM-024 requirement is not just keeping the log but being able to
 * inspect it). Read-only, gated by `audit:read` (OWNER + CEO). The log stores
 * field NAMES only, never PHI values, so it is safe to surface here.
 */

const ListQuery = PageQuery.extend({
  action: z.nativeEnum(AuditAction).optional(),
  entityType: z.string().max(64).optional(),
})

export async function auditRoutes(app: FastifyInstance): Promise<void> {
  app.get(
    '/audit',
    { preHandler: [requireAuth, requirePermission('audit:read')] },
    async (req) => {
      const { skip, take, action, entityType } = ListQuery.parse(req.query)
      const orgId = req.user!.orgId

      const where: Prisma.AuditLogWhereInput = { orgId }
      if (action) where.action = action
      if (entityType) where.entityType = entityType

      const [rows, total] = await Promise.all([
        prisma.auditLog.findMany({
          where,
          orderBy: { at: 'desc' },
          skip,
          take,
          select: {
            id: true, at: true, actorUserId: true, actorRole: true,
            action: true, entityType: true, entityId: true, metadata: true, ip: true,
          },
        }),
        prisma.auditLog.count({ where }),
      ])

      // Resolve actor display names in one batch (the log stores only the id).
      const ids = [...new Set(rows.map((r) => r.actorUserId).filter((x): x is string => !!x))]
      const users = ids.length
        ? await prisma.user.findMany({ where: { id: { in: ids } }, select: { id: true, fullName: true } })
        : []
      const nameById = new Map(users.map((u) => [u.id, u.fullName]))

      return paginated(
        rows.map((r) => ({ ...r, actorName: r.actorUserId ? nameById.get(r.actorUserId) ?? null : null })),
        total,
        skip,
        take,
      )
    },
  )

  // Chain-integrity check — walks the hash chain and reports the first break.
  app.get(
    '/audit/integrity',
    { preHandler: [requireAuth, requirePermission('audit:read')] },
    async (req) => verifyAuditChain(req.user!.orgId),
  )
}
