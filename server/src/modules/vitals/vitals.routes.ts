import type { FastifyInstance } from 'fastify'
import { z } from 'zod'
import { AuditAction, VitalType, Prisma } from '@prisma/client'
import { prisma } from '../../lib/prisma.js'
import { appendAudit } from '../../lib/audit.js'
import { notFound } from '../../lib/errors.js'
import { PageQuery, paginated } from '../../lib/pagination.js'
import { requireAuth, requirePermission, assertResidentInScope } from '../rbac/guard.js'
import { evaluateAndPersistAlerts } from '../alerts/service.js'

/**
 * Vital signs — the second migrated entity, and the highest-frequency write in
 * the whole system (nursing logs these every shift). Nested under a resident so
 * scope is unambiguous: you cannot post a vital without naming whose it is.
 *
 * Decimal values are returned as `number` — clinical vitals are small and well
 * within float range. (Money, which is NOT small and must never touch float, is
 * the opposite case and lives in the centavos money util.)
 */

const ResidentParam = z.object({ residentId: z.string().min(1).max(40) })

const ListQuery = PageQuery.extend({
  type: z.nativeEnum(VitalType).optional(),
})

const CreateBody = z.object({
  type: z.nativeEnum(VitalType),
  value: z.number().finite(),
  unit: z.string().min(1).max(16),
  measuredAt: z.coerce.date().optional(), // defaults to now
  note: z.string().max(255).optional(),
})

interface VitalDTO {
  id: string
  type: VitalType
  value: number
  unit: string
  measuredAt: Date
  recordedById: string | null
  note: string | null
}

function toDTO(v: {
  id: string
  type: VitalType
  value: Prisma.Decimal
  unit: string
  measuredAt: Date
  recordedById: string | null
  note: string | null
}): VitalDTO {
  return { ...v, value: v.value.toNumber() }
}

export async function vitalRoutes(app: FastifyInstance): Promise<void> {
  // LIST for a resident (newest first), optionally filtered by type.
  app.get(
    '/residents/:residentId/vitals',
    { preHandler: [requireAuth, requirePermission('vitals:read')] },
    async (req) => {
      const { residentId } = ResidentParam.parse(req.params)
      const { skip, take, type } = ListQuery.parse(req.query)
      const user = req.user!

      await assertResidentInScope(req, residentId)

      const where: Prisma.VitalSignWhereInput = { residentId, orgId: user.orgId }
      if (type) where.type = type

      const [rows, total] = await Promise.all([
        prisma.vitalSign.findMany({
          where,
          orderBy: { measuredAt: 'desc' },
          skip,
          take,
          select: {
            id: true,
            type: true,
            value: true,
            unit: true,
            measuredAt: true,
            recordedById: true,
            note: true,
          },
        }),
        prisma.vitalSign.count({ where }),
      ])

      return paginated(rows.map(toDTO), total, skip, take)
    },
  )

  // RECORD a vital.
  app.post(
    '/residents/:residentId/vitals',
    { preHandler: [requireAuth, requirePermission('vitals:write')] },
    async (req, reply) => {
      const { residentId } = ResidentParam.parse(req.params)
      const body = CreateBody.parse(req.body)
      const user = req.user!

      await assertResidentInScope(req, residentId)

      // The resident must belong to the caller's org (scope check above only
      // proves linkage for resident-scoped roles; confirm existence in-org).
      const resident = await prisma.resident.findFirst({
        where: { id: residentId, orgId: user.orgId },
        select: { id: true },
      })
      if (!resident) throw notFound('Resident not found')

      const created = await prisma.vitalSign.create({
        data: {
          orgId: user.orgId,
          residentId,
          type: body.type,
          value: new Prisma.Decimal(body.value),
          unit: body.unit,
          measuredAt: body.measuredAt ?? new Date(),
          recordedById: user.id,
          note: body.note ?? null,
        },
        select: {
          id: true,
          type: true,
          value: true,
          unit: true,
          measuredAt: true,
          recordedById: true,
          note: true,
        },
      })

      await appendAudit({
        orgId: user.orgId,
        action: AuditAction.CREATE,
        entityType: 'VitalSign',
        entityId: created.id,
        actorUserId: user.id,
        actorRole: user.role,
        // The vital's numeric value is PHI — record only that a reading of this
        // type was taken, never the value itself.
        metadata: { residentId, type: created.type },
        ip: req.ip,
        userAgent: req.headers['user-agent'],
      })

      // Auto-evaluate the conflict rules now that a new reading exists. A low
      // glucose reading, for instance, raises a hypoglycemia alert immediately —
      // no manual "check conflicts" needed. A rule failure must never fail the
      // vital write itself, so this is best-effort.
      try {
        await evaluateAndPersistAlerts({
          orgId: user.orgId,
          residentId,
          actorUserId: user.id,
          actorRole: user.role,
          ip: req.ip,
          userAgent: req.headers['user-agent'],
        })
      } catch (err) {
        req.log.error({ err, residentId }, 'auto alert evaluation failed after vital write')
      }

      return reply.status(201).send(toDTO(created))
    },
  )
}
