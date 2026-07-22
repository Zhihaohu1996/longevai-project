import type { FastifyInstance } from 'fastify'
import { z } from 'zod'
import { AuditAction, AssessmentType, Prisma } from '@prisma/client'
import { prisma } from '../../lib/prisma.js'
import { appendAudit } from '../../lib/audit.js'
import { notFound } from '../../lib/errors.js'
import { requireAuth, requirePermission, assertResidentInScope } from '../rbac/guard.js'

/**
 * Assessments — standardized geriatric scales (Barthel, GDS, WHOQOL, TUG, MMSE,
 * BMI) stored as a time series so a dashboard can plot a resident's trajectory.
 * `score` is the headline number; scale-specific sub-scores (e.g. WHOQOL
 * domains) live in the JSON `detail`.
 */

const ResidentParam = z.object({ residentId: z.string().min(1).max(40) })

const CreateBody = z.object({
  type: z.nativeEnum(AssessmentType),
  score: z.number().finite(),
  // Sub-scores, e.g. WHOQOL { physical, psychological, social, environment }.
  detail: z.record(z.string(), z.number()).optional(),
  assessedAt: z.coerce.date().optional(),
  note: z.string().max(500).optional(),
})

const ListQuery = z.object({
  type: z.nativeEnum(AssessmentType).optional(),
  order: z.enum(['asc', 'desc']).default('asc'), // asc = chronological (trajectory)
  take: z.coerce.number().int().min(1).max(200).default(100),
})

const SELECT = {
  id: true,
  residentId: true,
  type: true,
  score: true,
  detail: true,
  assessedById: true,
  assessedAt: true,
  note: true,
} as const

type Row = Prisma.AssessmentGetPayload<{ select: typeof SELECT }>

function toDTO(a: Row) {
  return {
    id: a.id,
    residentId: a.residentId,
    type: a.type,
    score: a.score.toNumber(),
    detail: (a.detail ?? null) as Record<string, number> | null,
    assessedById: a.assessedById,
    assessedAt: a.assessedAt,
    note: a.note,
  }
}

export async function assessmentRoutes(app: FastifyInstance): Promise<void> {
  // RECORD an assessment for a resident.
  app.post(
    '/residents/:residentId/assessments',
    { preHandler: [requireAuth, requirePermission('assessment:write')] },
    async (req, reply) => {
      const { residentId } = ResidentParam.parse(req.params)
      const body = CreateBody.parse(req.body)
      const user = req.user!
      await assertResidentInScope(req, residentId)

      const resident = await prisma.resident.findFirst({
        where: { id: residentId, orgId: user.orgId },
        select: { id: true },
      })
      if (!resident) throw notFound('Resident not found')

      const created = await prisma.assessment.create({
        data: {
          orgId: user.orgId,
          residentId,
          type: body.type,
          score: new Prisma.Decimal(body.score),
          detail: (body.detail ?? undefined) as Prisma.InputJsonValue | undefined,
          assessedById: user.id,
          assessedAt: body.assessedAt ?? new Date(),
          note: body.note ?? null,
        },
        select: SELECT,
      })

      await appendAudit({
        orgId: user.orgId,
        action: AuditAction.CREATE,
        entityType: 'Assessment',
        entityId: created.id,
        actorUserId: user.id,
        actorRole: user.role,
        // Code + type only — never the score value (that's clinical PHI).
        metadata: { residentId, type: body.type },
        ip: req.ip,
        userAgent: req.headers['user-agent'],
      })

      return reply.status(201).send(toDTO(created))
    },
  )

  // LIST a resident's assessments — chronological by default (trajectory).
  app.get(
    '/residents/:residentId/assessments',
    { preHandler: [requireAuth, requirePermission('assessment:read')] },
    async (req) => {
      const { residentId } = ResidentParam.parse(req.params)
      const { type, order, take } = ListQuery.parse(req.query)
      const user = req.user!
      await assertResidentInScope(req, residentId)

      const where: Prisma.AssessmentWhereInput = { residentId, orgId: user.orgId }
      if (type) where.type = type

      const rows = await prisma.assessment.findMany({
        where,
        orderBy: { assessedAt: order },
        take,
        select: SELECT,
      })

      return { data: rows.map(toDTO) }
    },
  )
}
