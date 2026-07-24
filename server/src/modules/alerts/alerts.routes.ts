import type { FastifyInstance } from 'fastify'
import { z } from 'zod'
import { AuditAction, AlertStatus, AlertSeverity, Prisma } from '@prisma/client'
import { prisma } from '../../lib/prisma.js'
import { appendAuditFromReq } from '../../lib/audit.js'
import { notFound, conflict } from '../../lib/errors.js'
import { PageQuery, paginated } from '../../lib/pagination.js'
import { requireAuth, requirePermission, assertResidentInScope } from '../rbac/guard.js'
import { ALERT_SELECT, toAlertDTO, evaluateAndPersistAlerts } from './service.js'

/**
 * Alerts — the cross-role backbone. A conflict the rule engine detects for one
 * resident becomes an Alert row that every clinical panel (and the CEO's) reads.
 *
 * We persist the rule CODE + structured `evidence`, never a rendered string;
 * bilingual text is composed at read time via renderAlertText, so a record shows
 * correctly in ES or EN with no migration (schema convention).
 */

const ResidentParam = z.object({ residentId: z.string().min(1).max(40) })
const AlertParam = z.object({ id: z.string().min(1).max(40) })

const ListQuery = PageQuery.extend({
  status: z.nativeEnum(AlertStatus).optional(),
  severity: z.nativeEnum(AlertSeverity).optional(),
  residentId: z.string().min(1).max(40).optional(),
})

// A caller may acknowledge, resolve or dismiss — never re-open (that's what a
// fresh evaluation does). OPEN is therefore not an accepted target here.
const PatchBody = z.object({
  status: z.enum([AlertStatus.ACKNOWLEDGED, AlertStatus.RESOLVED, AlertStatus.DISMISSED]),
})

export async function alertRoutes(app: FastifyInstance): Promise<void> {
  // EVALUATE — run the rule engine for one resident and persist any new alerts.
  // Idempotent: an OPEN alert for the same (resident, rule) is not duplicated.
  app.post(
    '/residents/:residentId/alerts/evaluate',
    { preHandler: [requireAuth, requirePermission('alert:write')] },
    async (req, reply) => {
      const { residentId } = ResidentParam.parse(req.params)
      const user = req.user!
      await assertResidentInScope(req, residentId)

      const { created, duplicatesSkipped } = await evaluateAndPersistAlerts({
        orgId: user.orgId,
        residentId,
        actorUserId: user.id,
        actorRole: user.role,
        ip: req.ip,
        userAgent: req.headers['user-agent'],
      })

      return reply.status(created.length ? 201 : 200).send({
        residentId,
        created: created.length,
        duplicatesSkipped,
        alerts: created.map(toAlertDTO),
      })
    },
  )

  // LIST — org-wide, cross-role. Defaults to active alerts (open + acknowledged).
  app.get(
    '/alerts',
    { preHandler: [requireAuth, requirePermission('alert:read')] },
    async (req) => {
      const { skip, take, status, severity, residentId } = ListQuery.parse(req.query)
      const user = req.user!

      const where: Prisma.AlertWhereInput = { orgId: user.orgId }
      where.status = status ?? { in: [AlertStatus.OPEN, AlertStatus.ACKNOWLEDGED] }
      if (severity) where.severity = severity
      if (residentId) where.residentId = residentId

      const [rows, total] = await Promise.all([
        prisma.alert.findMany({
          where,
          orderBy: [{ severity: 'desc' }, { createdAt: 'desc' }],
          skip,
          take,
          select: ALERT_SELECT,
        }),
        prisma.alert.count({ where }),
      ])

      return paginated(rows.map(toAlertDTO), total, skip, take)
    },
  )

  // ACKNOWLEDGE / RESOLVE / DISMISS a single alert.
  app.patch(
    '/alerts/:id',
    { preHandler: [requireAuth, requirePermission('alert:write')] },
    async (req) => {
      const { id } = AlertParam.parse(req.params)
      const { status } = PatchBody.parse(req.body)
      const user = req.user!

      const existing = await prisma.alert.findFirst({
        where: { id, orgId: user.orgId },
        select: { id: true, residentId: true, ruleCode: true },
      })
      if (!existing) throw notFound('Alert not found')

      // The uniqueness slot must stay held while the alert is still ACTIVE
      // (ACKNOWLEDGED is still live on every dashboard); otherwise the very
      // next auto-evaluation re-raises a duplicate of an alert someone just
      // acknowledged. The slot frees only on RESOLVED/DISMISSED — after which
      // a persistent condition legitimately gets a FRESH alert.
      const data: Prisma.AlertUpdateInput = {
        status,
        openKey: status === AlertStatus.ACKNOWLEDGED ? `${user.orgId}:${existing.residentId}:${existing.ruleCode}` : null,
      }
      if (status === AlertStatus.ACKNOWLEDGED) {
        data.acknowledgedById = user.id
        data.acknowledgedAt = new Date()
      } else if (status === AlertStatus.RESOLVED) {
        data.resolvedAt = new Date()
      }

      let updated
      try {
        updated = await prisma.alert.update({ where: { id }, data, select: ALERT_SELECT })
      } catch (e) {
        // Re-opening a resolved alert while a NEWER active row exists for the
        // same rule — the newer one owns the slot; this is a conflict, not a 500.
        if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002') {
          throw conflict('An active alert for this rule already exists')
        }
        throw e
      }

      await appendAuditFromReq(req, {
        action: AuditAction.UPDATE,
        entityType: 'Alert',
        entityId: id,
        metadata: { status },
      })

      return toAlertDTO(updated)
    },
  )
}
