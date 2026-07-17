import type { FastifyInstance } from 'fastify'
import { z } from 'zod'
import { AuditAction, RiskLevel, Prisma } from '@prisma/client'
import { prisma } from '../../lib/prisma.js'
import { appendAudit } from '../../lib/audit.js'
import { notFound, forbidden } from '../../lib/errors.js'
import { env } from '../../config/env.js'
import { PageQuery, paginated } from '../../lib/pagination.js'
import { requireAuth, requirePermission, assertResidentInScope } from '../rbac/guard.js'
import { isResidentScoped } from '../rbac/permissions.js'

/**
 * Resident CRUD — the first entity migrated mock -> API.
 *
 * Every query is scoped to the caller's org. Resident-scoped roles (FAMILY,
 * RESIDENT) additionally see ONLY residents linked to them. The API returns
 * enum CODES (riskLevel), never display strings — the SPA localizes them, so
 * the same record renders in ES or EN with no server change.
 */

// A stable, non-PHI-leaking projection. `notes`/`profile` come back only on the
// single-resident read, not in list responses.
const listSelect = {
  id: true,
  firstName: true,
  lastName: true,
  room: true,
  birthDate: true,
  admittedAt: true,
  riskLevel: true,
  isSynthetic: true,
} satisfies Prisma.ResidentSelect

const detailSelect = {
  ...listSelect,
  dischargedAt: true,
  notes: true,
  profile: true,
  createdAt: true,
  updatedAt: true,
} satisfies Prisma.ResidentSelect

const CreateBody = z.object({
  firstName: z.string().min(1).max(80),
  lastName: z.string().min(1).max(80),
  birthDate: z.coerce.date(),
  admittedAt: z.coerce.date(),
  room: z.string().max(20).optional(),
  riskLevel: z.nativeEnum(RiskLevel).default(RiskLevel.GREEN),
  notes: z.string().max(10_000).optional(),
  // Defaults to synthetic. Flipping it to a real record is gated below.
  isSynthetic: z.boolean().default(true),
})

const UpdateBody = z
  .object({
    room: z.string().max(20).nullable(),
    riskLevel: z.nativeEnum(RiskLevel),
    notes: z.string().max(10_000).nullable(),
    dischargedAt: z.coerce.date().nullable(),
  })
  .partial()

const IdParam = z.object({ id: z.string().min(1).max(40) })

/** Resident-scoped roles only ever see their linked residents. */
async function scopedResidentIds(userId: string): Promise<string[]> {
  const links = await prisma.residentAccess.findMany({
    where: { userId },
    select: { residentId: true },
  })
  return links.map((l) => l.residentId)
}

export async function residentRoutes(app: FastifyInstance): Promise<void> {
  // LIST
  app.get(
    '/residents',
    { preHandler: [requireAuth, requirePermission('resident:read')] },
    async (req) => {
      const { skip, take } = PageQuery.parse(req.query)
      const user = req.user!

      const where: Prisma.ResidentWhereInput = { orgId: user.orgId }
      if (isResidentScoped(user.role)) {
        where.id = { in: await scopedResidentIds(user.id) }
      }

      const [data, total] = await Promise.all([
        prisma.resident.findMany({
          where,
          select: listSelect,
          orderBy: [{ riskLevel: 'desc' }, { lastName: 'asc' }],
          skip,
          take,
        }),
        prisma.resident.count({ where }),
      ])

      return paginated(data, total, skip, take)
    },
  )

  // READ ONE  (audited — this is an individual clinical record access)
  app.get(
    '/residents/:id',
    { preHandler: [requireAuth, requirePermission('resident:read')] },
    async (req) => {
      const { id } = IdParam.parse(req.params)
      const user = req.user!

      await assertResidentInScope(req, id) // 403 if outside org/link

      const resident = await prisma.resident.findFirst({
        where: { id, orgId: user.orgId },
        select: detailSelect,
      })
      if (!resident) throw notFound('Resident not found')

      await appendAudit({
        orgId: user.orgId,
        action: AuditAction.READ,
        entityType: 'Resident',
        entityId: id,
        actorUserId: user.id,
        actorRole: user.role,
        ip: req.ip,
        userAgent: req.headers['user-agent'],
      })

      return resident
    },
  )

  // CREATE
  app.post(
    '/residents',
    { preHandler: [requireAuth, requirePermission('resident:create')] },
    async (req, reply) => {
      const body = CreateBody.parse(req.body)
      const user = req.user!

      // SAFETY GATE (roadmap §9): a real, non-synthetic resident may only be
      // created once the environment is explicitly cleared for real PHI. This
      // is one of the two controls; consent capture is the other.
      if (!body.isSynthetic && !env.ALLOW_REAL_PHI) {
        throw forbidden(
          'Creating a non-synthetic resident requires ALLOW_REAL_PHI=true and the §9 minimum-protection gate.',
        )
      }

      const resident = await prisma.resident.create({
        data: { orgId: user.orgId, ...body },
        select: detailSelect,
      })

      await appendAudit({
        orgId: user.orgId,
        action: AuditAction.CREATE,
        entityType: 'Resident',
        entityId: resident.id,
        actorUserId: user.id,
        actorRole: user.role,
        metadata: { isSynthetic: resident.isSynthetic },
        ip: req.ip,
        userAgent: req.headers['user-agent'],
      })

      return reply.status(201).send(resident)
    },
  )

  // UPDATE
  app.patch(
    '/residents/:id',
    { preHandler: [requireAuth, requirePermission('resident:write')] },
    async (req) => {
      const { id } = IdParam.parse(req.params)
      const body = UpdateBody.parse(req.body)
      const user = req.user!

      await assertResidentInScope(req, id)

      const exists = await prisma.resident.findFirst({
        where: { id, orgId: user.orgId },
        select: { id: true },
      })
      if (!exists) throw notFound('Resident not found')

      const resident = await prisma.resident.update({
        where: { id },
        data: body,
        select: detailSelect,
      })

      await appendAudit({
        orgId: user.orgId,
        action: AuditAction.UPDATE,
        entityType: 'Resident',
        entityId: id,
        actorUserId: user.id,
        actorRole: user.role,
        // Field NAMES only — never the old/new PHI values.
        metadata: { changed: Object.keys(body) },
        ip: req.ip,
        userAgent: req.headers['user-agent'],
      })

      return resident
    },
  )
}
