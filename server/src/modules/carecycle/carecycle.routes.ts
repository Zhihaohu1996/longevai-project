import type { FastifyInstance } from 'fastify'
import { z } from 'zod'
import { AssessmentType, AuditAction, CareCycleStatus, Prisma } from '@prisma/client'
import { prisma } from '../../lib/prisma.js'
import { appendAuditFromReq } from '../../lib/audit.js'
import { notFound, conflict } from '../../lib/errors.js'
import { requireAuth, requirePermission, assertResidentInScope, scopedResidentIds } from '../rbac/guard.js'
import { isResidentScoped } from '../rbac/permissions.js'
import { toCareCycleDTO, DEFAULT_MILESTONES, MILESTONE_CATALOG, currentWeek } from './service.js'
import { computeQuadrant } from './quadrant.js'

/**
 * CareCycle — the 16-week integral care cycle ("Modelo Plenitud"). Reads return
 * a DERIVED view (current week, phase, milestone status computed from
 * startDate); nothing time-relative is stored, so the cycle advances on its own.
 */

const ResidentParam = z.object({ residentId: z.string().min(1).max(40) })
const IdParam = z.object({ id: z.string().min(1).max(40) })

const CLOCK_SKEW_MS = 5 * 60 * 1000

// lengthWeeks is fixed at 16 — the whole "Modelo Plenitud" methodology is a
// 16-week cycle, and the phase/milestone/report derivation is defined against
// 16. Not exposed as a knob so those derivations can never be handed a length
// they don't cover.
const CYCLE_LENGTH_WEEKS = 16

const StartBody = z.object({
  startDate: z.coerce.date().optional(),
})

const CyclePatch = z
  .object({ status: z.nativeEnum(CareCycleStatus) })

const MilestonePatch = z
  .object({ completed: z.boolean() })

// One request pulls the cycle + its milestones; the DTO is derived from these.
const CYCLE_INCLUDE = {
  milestones: { select: { id: true, week: true, type: true, completedAt: true } },
} as const

export async function carecycleRoutes(app: FastifyInstance): Promise<void> {
  // The resident's active cycle (derived). 200 with { cycle: null } when none —
  // an absent cycle is a normal state for the UI, not an error.
  app.get(
    '/residents/:residentId/carecycle',
    { preHandler: [requireAuth, requirePermission('carecycle:read')] },
    async (req) => {
      const { residentId } = ResidentParam.parse(req.params)
      const user = req.user!
      await assertResidentInScope(req, residentId)
      const cycle = await prisma.careCycle.findFirst({
        where: { residentId, orgId: user.orgId, status: CareCycleStatus.ACTIVE },
        orderBy: { cycleNumber: 'desc' },
        select: { id: true, residentId: true, cycleNumber: true, status: true, startDate: true, lengthWeeks: true, ...CYCLE_INCLUDE },
      })
      return { cycle: cycle ? toCareCycleDTO(cycle) : null }
    },
  )

  // The 4-quadrant evolution report (Physical/Nutritional/Emotional/Clinical
  // vs. the Week-1 baseline) — DERIVED from the real assessment, meal and
  // vitals series inside the active cycle's window. { quadrant: null } when
  // the resident has no active cycle.
  app.get(
    '/residents/:residentId/carecycle/quadrant',
    { preHandler: [requireAuth, requirePermission('carecycle:read')] },
    async (req) => {
      const { residentId } = ResidentParam.parse(req.params)
      const user = req.user!
      await assertResidentInScope(req, residentId)
      const cycle = await prisma.careCycle.findFirst({
        where: { residentId, orgId: user.orgId, status: CareCycleStatus.ACTIVE },
        orderBy: { cycleNumber: 'desc' },
        select: { id: true, startDate: true, lengthWeeks: true },
      })
      if (!cycle) return { quadrant: null }

      const [assessments, meals, vitals] = await Promise.all([
        prisma.assessment.findMany({
          where: { residentId, orgId: user.orgId, type: { in: [AssessmentType.BARTHEL, AssessmentType.GDS] }, assessedAt: { gte: cycle.startDate } },
          select: { type: true, score: true, assessedAt: true },
        }),
        prisma.mealAdherence.findMany({
          where: { residentId, orgId: user.orgId, date: { gte: cycle.startDate } },
          select: { percent: true, date: true },
        }),
        prisma.vitalSign.findMany({
          where: { residentId, orgId: user.orgId, measuredAt: { gte: cycle.startDate } },
          select: { type: true, value: true, measuredAt: true },
        }),
      ])
      const week0 = currentWeek(cycle.startDate, cycle.lengthWeeks)
      return {
        quadrant: computeQuadrant(
          cycle.startDate,
          week0,
          cycle.lengthWeeks,
          assessments.map((a) => ({ type: a.type, score: a.score.toNumber(), assessedAt: a.assessedAt })),
          meals.map((m) => ({ percent: m.percent, date: m.date })),
          vitals.map((v) => ({ type: v.type, value: v.value.toNumber(), measuredAt: v.measuredAt })),
        ),
      }
    },
  )

  // All active cycles in the org (facility roster / overview). A resident-scoped
  // caller (RESIDENT/FAMILY) is narrowed to their OWN linked residents, exactly
  // like GET /residents — the permission grants the read, the scope decides the
  // rows, so a resident can never enumerate the roster through this list.
  app.get(
    '/carecycles',
    { preHandler: [requireAuth, requirePermission('carecycle:read')] },
    async (req) => {
      const user = req.user!
      const where: Prisma.CareCycleWhereInput = { orgId: user.orgId, status: CareCycleStatus.ACTIVE }
      if (isResidentScoped(user.role)) {
        where.residentId = { in: await scopedResidentIds(user.id) }
      }
      const cycles = await prisma.careCycle.findMany({
        where,
        orderBy: { createdAt: 'asc' },
        select: { id: true, residentId: true, cycleNumber: true, status: true, startDate: true, lengthWeeks: true, ...CYCLE_INCLUDE },
      })
      return { data: cycles.map((c) => toCareCycleDTO(c)) }
    },
  )

  // Start (or renew) a resident's cycle. Renewal bumps cycleNumber; a resident
  // may have only ONE active cycle at a time.
  app.post(
    '/residents/:residentId/carecycle',
    { preHandler: [requireAuth, requirePermission('carecycle:write')] },
    async (req, reply) => {
      const { residentId } = ResidentParam.parse(req.params)
      const body = StartBody.parse(req.body)
      const user = req.user!
      await assertResidentInScope(req, residentId)

      const startDate = body.startDate ?? new Date()
      if (startDate.getTime() > Date.now() + CLOCK_SKEW_MS) throw conflict('startDate cannot be in the future')

      const lastCycle = await prisma.careCycle.findFirst({
        where: { residentId, orgId: user.orgId },
        orderBy: { cycleNumber: 'desc' },
        select: { cycleNumber: true },
      })
      const cycleNumber = (lastCycle?.cycleNumber ?? 0) + 1

      // activeKey = residentId enforces "one ACTIVE cycle per resident" at the
      // DB level; a concurrent second start hits P2002 rather than creating a
      // duplicate. cycleNumber is likewise unique per resident.
      let created
      try {
        created = await prisma.careCycle.create({
          data: {
            orgId: user.orgId,
            residentId,
            cycleNumber,
            startDate,
            lengthWeeks: CYCLE_LENGTH_WEEKS,
            activeKey: residentId,
            createdById: user.id,
            milestones: {
              create: DEFAULT_MILESTONES.map((type) => ({
                orgId: user.orgId,
                residentId,
                week: MILESTONE_CATALOG[type].week,
                type,
              })),
            },
          },
          select: { id: true, residentId: true, cycleNumber: true, status: true, startDate: true, lengthWeeks: true, ...CYCLE_INCLUDE },
        })
      } catch (e) {
        if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002') {
          throw conflict('Resident already has an active care cycle')
        }
        throw e
      }

      await appendAuditFromReq(req, {
        action: AuditAction.CREATE,
        entityType: 'CareCycle',
        entityId: created.id,
        metadata: { residentId, cycleNumber },
      })
      return reply.status(201).send(toCareCycleDTO(created))
    },
  )

  // Close or discharge a cycle.
  app.patch(
    '/carecycles/:id',
    { preHandler: [requireAuth, requirePermission('carecycle:write')] },
    async (req) => {
      const { id } = IdParam.parse(req.params)
      const body = CyclePatch.parse(req.body)
      const user = req.user!
      const existing = await prisma.careCycle.findFirst({ where: { id, orgId: user.orgId }, select: { id: true, residentId: true } })
      if (!existing) throw notFound('Care cycle not found')

      // Keep activeKey in sync with status so the DB "one ACTIVE per resident"
      // constraint frees up when a cycle closes / discharges. Re-activating
      // while ANOTHER cycle is active hits that same constraint → 409, not 500.
      let updated
      try {
        updated = await prisma.careCycle.update({
          where: { id },
          data: { status: body.status, activeKey: body.status === CareCycleStatus.ACTIVE ? existing.residentId : null },
          select: { id: true, residentId: true, cycleNumber: true, status: true, startDate: true, lengthWeeks: true, ...CYCLE_INCLUDE },
        })
      } catch (e) {
        if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002') {
          throw conflict('Resident already has an active care cycle')
        }
        throw e
      }
      await appendAuditFromReq(req, {
        action: AuditAction.UPDATE,
        entityType: 'CareCycle',
        entityId: id,
        metadata: { residentId: existing.residentId, status: body.status },
      })
      return toCareCycleDTO(updated)
    },
  )

  // Mark a milestone complete / incomplete.
  app.patch(
    '/care-milestones/:id',
    { preHandler: [requireAuth, requirePermission('carecycle:write')] },
    async (req) => {
      const { id } = IdParam.parse(req.params)
      const body = MilestonePatch.parse(req.body)
      const user = req.user!
      const existing = await prisma.careMilestone.findFirst({ where: { id, orgId: user.orgId }, select: { id: true, cycleId: true, residentId: true } })
      if (!existing) throw notFound('Milestone not found')

      await prisma.careMilestone.update({
        where: { id },
        data: { completedAt: body.completed ? new Date() : null },
      })
      await appendAuditFromReq(req, {
        action: AuditAction.UPDATE,
        entityType: 'CareMilestone',
        entityId: id,
        metadata: { residentId: existing.residentId, completed: body.completed },
      })

      const cycle = await prisma.careCycle.findFirstOrThrow({
        where: { id: existing.cycleId },
        select: { id: true, residentId: true, cycleNumber: true, status: true, startDate: true, lengthWeeks: true, ...CYCLE_INCLUDE },
      })
      return toCareCycleDTO(cycle)
    },
  )
}
