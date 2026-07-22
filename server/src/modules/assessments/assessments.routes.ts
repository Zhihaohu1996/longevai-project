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

/** Clinically valid score range per scale — a Barthel of 4000 or an MMSE of
 *  -50 is a data-entry error, not a reading, and must never reach a chart. */
const SCORE_RANGE: Record<AssessmentType, [number, number]> = {
  [AssessmentType.BARTHEL]: [0, 100],
  [AssessmentType.GDS]: [0, 15],
  [AssessmentType.WHOQOL]: [0, 100],
  [AssessmentType.TUG]: [0, 600], // seconds
  [AssessmentType.MMSE]: [0, 30],
  [AssessmentType.BMI]: [5, 100],
}

const CLOCK_SKEW_MS = 5 * 60 * 1000

const CreateBody = z
  .object({
    type: z.nativeEnum(AssessmentType),
    score: z.number().finite(),
    // Sub-scores, e.g. WHOQOL { physical, psychological, social, environment }.
    detail: z.record(z.string(), z.number().finite().min(-1000).max(10000)).optional(),
    assessedAt: z.coerce.date().optional(),
    note: z.string().max(500).optional(),
  })
  .superRefine((b, ctx) => {
    const [min, max] = SCORE_RANGE[b.type]
    if (b.score < min || b.score > max) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['score'], message: `${b.type} score must be between ${min} and ${max}` })
    }
    if (b.assessedAt) {
      if (b.assessedAt.getTime() > Date.now() + CLOCK_SKEW_MS) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['assessedAt'], message: 'assessedAt cannot be in the future' })
      }
      if (b.assessedAt < new Date('2000-01-01')) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['assessedAt'], message: 'assessedAt is implausibly old' })
      }
    }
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

      // Always window on the NEWEST rows — `asc + take` alone would return the
      // oldest N and silently drop the most recent points once a series grows
      // past the window. Fetch newest-first, then flip for chronological order.
      const rows = await prisma.assessment.findMany({
        where,
        orderBy: { assessedAt: 'desc' },
        take,
        select: SELECT,
      })
      if (order === 'asc') rows.reverse()

      return { data: rows.map(toDTO) }
    },
  )
}
