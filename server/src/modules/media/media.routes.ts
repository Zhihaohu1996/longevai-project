import type { FastifyInstance } from 'fastify'
import { z } from 'zod'
import { AuditAction, MediaCategory, Prisma } from '@prisma/client'
import { prisma } from '../../lib/prisma.js'
import { appendAuditFromReq } from '../../lib/audit.js'
import { badRequest } from '../../lib/errors.js'
import { requireAuth, requirePermission, assertResidentInScope } from '../rbac/guard.js'

/**
 * Family Portal "Moments Gallery" — team-curated moments (category + caption +
 * date) shared with the family for their relative. Resident-scoped throughout,
 * so a family member only ever sees their own relative's moments.
 *
 * SYNTHETIC-ONLY: no real photo is stored or uploaded — a moment is a category +
 * caption + date, rendered as a tinted tile on the family side. A real-photo
 * pipeline would be gated behind ALLOW_REAL_PHI + consent, deliberately not here.
 */

const ResidentParam = z.object({ residentId: z.string().min(1).max(40) })
const CLOCK_SKEW_MS = 5 * 60 * 1000

const CreateBody = z.object({
  category: z.nativeEnum(MediaCategory),
  caption: z.string().trim().min(1).max(280),
  takenAt: z.coerce.date().optional(),
})

const SELECT = {
  id: true,
  residentId: true,
  category: true,
  caption: true,
  takenAt: true,
  createdAt: true,
} as const

type MediaRow = Prisma.MediaAssetGetPayload<{ select: typeof SELECT }>

const toDTO = (m: MediaRow) => ({
  id: m.id,
  residentId: m.residentId,
  category: m.category,
  caption: m.caption,
  takenAt: m.takenAt.toISOString(),
  createdAt: m.createdAt.toISOString(),
})

export async function mediaRoutes(app: FastifyInstance): Promise<void> {
  // A resident's moments gallery, newest first.
  app.get(
    '/residents/:residentId/media',
    { preHandler: [requireAuth, requirePermission('media:read')] },
    async (req) => {
      const { residentId } = ResidentParam.parse(req.params)
      const user = req.user!
      await assertResidentInScope(req, residentId)
      const rows = await prisma.mediaAsset.findMany({
        where: { orgId: user.orgId, residentId },
        orderBy: { takenAt: 'desc' },
        select: SELECT,
      })
      return { data: rows.map(toDTO) }
    },
  )

  // The care team curates a moment (media:write — family reads only).
  app.post(
    '/residents/:residentId/media',
    { preHandler: [requireAuth, requirePermission('media:write')] },
    async (req, reply) => {
      const { residentId } = ResidentParam.parse(req.params)
      const body = CreateBody.parse(req.body)
      const user = req.user!
      await assertResidentInScope(req, residentId)

      const takenAt = body.takenAt ?? new Date()
      if (takenAt.getTime() > Date.now() + CLOCK_SKEW_MS) throw badRequest('takenAt cannot be in the future')

      const created = await prisma.mediaAsset.create({
        data: { orgId: user.orgId, residentId, category: body.category, caption: body.caption, takenAt, uploadedById: user.id },
        select: SELECT,
      })
      await appendAuditFromReq(req, {
        action: AuditAction.CREATE,
        entityType: 'MediaAsset',
        entityId: created.id,
        metadata: { residentId, category: created.category },
      })
      return reply.status(201).send(toDTO(created))
    },
  )
}
