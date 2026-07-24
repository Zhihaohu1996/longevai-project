import type { FastifyInstance } from 'fastify'
import { z } from 'zod'
import { AuditAction, VisitStatus, SessionStatus, Prisma } from '@prisma/client'
import { prisma } from '../../lib/prisma.js'
import { appendAuditFromReq } from '../../lib/audit.js'
import { notFound, forbidden, badRequest } from '../../lib/errors.js'
import { requireAuth, requirePermission, assertResidentInScope } from '../rbac/guard.js'
import { isResidentScoped } from '../rbac/permissions.js'

/**
 * Family Portal "Visit Scheduler" (Module: family portal). The family requests a
 * visit for their relative (PENDING); the care team CONFIRMS or DECLINES it.
 * Every read/write is resident-scoped, so a family member only ever touches their
 * own relative's visits. Each request is checked against the resident's session
 * agenda so a slot that clashes with therapy is flagged (`conflict`).
 */

const ResidentParam = z.object({ residentId: z.string().min(1).max(40) })
const IdParam = z.object({ id: z.string().min(1).max(40) })
const CLOCK_SKEW_MS = 5 * 60 * 1000
const CONFLICT_WINDOW_MS = 60 * 60 * 1000 // buffer around a session that a visit clashes with
const MAX_SESSION_MS = 8 * 60 * 60 * 1000 // Session.durationMin is capped at 480 min

const CreateBody = z.object({
  requestedAt: z.coerce.date(),
  familyNote: z.string().trim().max(500).optional(),
})

const DecideBody = z.object({
  status: z.nativeEnum(VisitStatus).refine((s) => s !== VisitStatus.PENDING, 'status must be CONFIRMED or DECLINED'),
  teamNote: z.string().trim().max(500).optional(),
})

const SELECT = {
  id: true,
  residentId: true,
  requestedAt: true,
  status: true,
  familyNote: true,
  teamNote: true,
  createdAt: true,
} as const

type VisitRow = Prisma.VisitRequestGetPayload<{ select: typeof SELECT }>

const toDTO = (v: VisitRow, conflictsWithSession: boolean) => ({
  id: v.id,
  residentId: v.residentId,
  requestedAt: v.requestedAt.toISOString(),
  status: v.status,
  familyNote: v.familyNote,
  teamNote: v.teamNote,
  createdAt: v.createdAt.toISOString(),
  conflict: conflictsWithSession,
})

export async function visitRoutes(app: FastifyInstance): Promise<void> {
  // The resident's visit requests, soonest first, each flagged if it clashes
  // with a scheduled therapy/clinical session (±1h).
  app.get(
    '/residents/:residentId/visits',
    { preHandler: [requireAuth, requirePermission('visit:read')] },
    async (req) => {
      const { residentId } = ResidentParam.parse(req.params)
      const user = req.user!
      await assertResidentInScope(req, residentId)

      const visits = await prisma.visitRequest.findMany({
        where: { orgId: user.orgId, residentId },
        orderBy: { requestedAt: 'asc' },
        select: SELECT,
      })
      if (visits.length === 0) return { data: [] }

      // Fetch the resident's SCHEDULED sessions across the visit span once (a
      // cancelled/missed session isn't a real clash). The lower bound backs off
      // by the max session length so a long session that STARTS before the span
      // but overlaps a visit is still caught.
      const reqTimes = visits.map((v) => v.requestedAt.getTime())
      const from = new Date(Math.min(...reqTimes) - CONFLICT_WINDOW_MS - MAX_SESSION_MS)
      const to = new Date(Math.max(...reqTimes) + CONFLICT_WINDOW_MS)
      const sessions = await prisma.session.findMany({
        where: { orgId: user.orgId, residentId, status: SessionStatus.SCHEDULED, scheduledAt: { gte: from, lte: to } },
        select: { scheduledAt: true, durationMin: true },
      })
      // A visit clashes if it falls within [start − buffer, start + duration + buffer].
      const clashes = (t: Date) =>
        sessions.some((s) => {
          const start = s.scheduledAt.getTime()
          const end = start + s.durationMin * 60_000
          return t.getTime() >= start - CONFLICT_WINDOW_MS && t.getTime() <= end + CONFLICT_WINDOW_MS
        })

      return { data: visits.map((v) => toDTO(v, clashes(v.requestedAt))) }
    },
  )

  // The family requests a visit (created PENDING).
  app.post(
    '/residents/:residentId/visits',
    { preHandler: [requireAuth, requirePermission('visit:write')] },
    async (req, reply) => {
      const { residentId } = ResidentParam.parse(req.params)
      const body = CreateBody.parse(req.body)
      const user = req.user!
      await assertResidentInScope(req, residentId)

      if (body.requestedAt.getTime() < Date.now() - CLOCK_SKEW_MS) {
        throw badRequest('The requested visit time is in the past')
      }

      const created = await prisma.visitRequest.create({
        data: {
          orgId: user.orgId,
          residentId,
          requestedById: user.id,
          requestedAt: body.requestedAt,
          familyNote: body.familyNote,
        },
        select: SELECT,
      })
      await appendAuditFromReq(req, {
        action: AuditAction.CREATE,
        entityType: 'VisitRequest',
        entityId: created.id,
        metadata: { residentId, requestedAt: created.requestedAt.toISOString() },
      })
      return reply.status(201).send(toDTO(created, false))
    },
  )

  // The care team confirms or declines a visit. Only staff decide — a family
  // member (resident-scoped) can request but never self-confirm.
  app.patch(
    '/visits/:id',
    { preHandler: [requireAuth, requirePermission('visit:write')] },
    async (req) => {
      const { id } = IdParam.parse(req.params)
      const body = DecideBody.parse(req.body)
      const user = req.user!
      if (isResidentScoped(user.role)) throw forbidden('Only the care team confirms or declines a visit')

      const existing = await prisma.visitRequest.findFirst({ where: { id, orgId: user.orgId }, select: { id: true, residentId: true } })
      if (!existing) throw notFound('Visit request not found')

      const updated = await prisma.visitRequest.update({
        where: { id },
        data: { status: body.status, teamNote: body.teamNote, decidedById: user.id },
        select: SELECT,
      })
      await appendAuditFromReq(req, {
        action: AuditAction.UPDATE,
        entityType: 'VisitRequest',
        entityId: id,
        metadata: { residentId: existing.residentId, status: body.status },
      })
      return toDTO(updated, false)
    },
  )
}
