import type { FastifyInstance } from 'fastify'
import { z } from 'zod'
import { AuditAction, Role, SessionType, SessionStatus, Prisma } from '@prisma/client'
import { prisma } from '../../lib/prisma.js'
import { appendAuditFromReq } from '../../lib/audit.js'
import { notFound } from '../../lib/errors.js'
import { orgTimezone, dateOnlyInTz, orgToday } from '../../lib/business-date.js'
import { requireAuth, requirePermission, assertResidentInScope } from '../rbac/guard.js'

/**
 * Module 6 — Personalized Schedule / Agenda. A resident's daily therapeutic,
 * clinical and recreational sessions. Every specialist that leads sessions can
 * schedule/reschedule/complete them (session:write); the coordinator's daily
 * agenda reads the whole org's sessions for today (session:read).
 *
 * "Today" is the FACILITY's business date (org timezone) — not UTC — so an
 * evening session never slips onto tomorrow's agenda during service.
 */

const ResidentParam = z.object({ residentId: z.string().min(1).max(40) })
const IdParam = z.object({ id: z.string().min(1).max(40) })
const DAY_MS = 24 * 60 * 60 * 1000

const WindowQuery = z.object({
  days: z.coerce.number().int().min(1).max(56).default(28),
})

const CreateBody = z.object({
  type: z.nativeEnum(SessionType),
  title: z.string().min(1).max(120),
  scheduledAt: z.coerce.date(),
  durationMin: z.coerce.number().int().min(5).max(480).default(30),
  ownerRole: z.nativeEnum(Role),
  notes: z.string().max(500).optional(),
})

const PatchBody = z
  .object({
    status: z.nativeEnum(SessionStatus).optional(),
    scheduledAt: z.coerce.date().optional(),
    notes: z.string().max(500).nullable().optional(),
  })
  .refine((b) => b.status !== undefined || b.scheduledAt !== undefined || b.notes !== undefined, {
    message: 'Provide at least one field to update',
  })

const SELECT = {
  id: true,
  residentId: true,
  type: true,
  title: true,
  scheduledAt: true,
  durationMin: true,
  status: true,
  ownerRole: true,
  notes: true,
} as const

type SessionRow = Prisma.SessionGetPayload<{ select: typeof SELECT }>

const toDTO = (s: SessionRow) => ({
  id: s.id,
  residentId: s.residentId,
  type: s.type,
  title: s.title,
  scheduledAt: s.scheduledAt.toISOString(),
  durationMin: s.durationMin,
  status: s.status,
  ownerRole: s.ownerRole,
  notes: s.notes,
})

export async function sessionRoutes(app: FastifyInstance): Promise<void> {
  // A resident's agenda: sessions from yesterday through the next N days (default
  // 28), oldest first. The panel groups them by day.
  app.get(
    '/residents/:residentId/sessions',
    { preHandler: [requireAuth, requirePermission('session:read')] },
    async (req) => {
      const { residentId } = ResidentParam.parse(req.params)
      const { days } = WindowQuery.parse(req.query)
      const user = req.user!
      await assertResidentInScope(req, residentId)

      const today = await orgToday(user.orgId)
      const from = new Date(today.getTime() - DAY_MS) // include yesterday for context
      const to = new Date(today.getTime() + (days + 1) * DAY_MS)

      const rows = await prisma.session.findMany({
        where: { orgId: user.orgId, residentId, scheduledAt: { gte: from, lt: to } },
        orderBy: { scheduledAt: 'asc' },
        select: SELECT,
      })
      // Include the facility timezone so the client renders session TIMES in the
      // org's zone, not the viewer's browser zone (times are org-anchored).
      return { data: rows.map(toDTO), timezone: await orgTimezone(user.orgId) }
    },
  )

  // The org's institutional agenda for TODAY (facility business date) — every
  // resident's sessions today, oldest first, with the resident's name/room for
  // the coordinator's "Daily Agenda Snapshot".
  app.get(
    '/sessions/today',
    { preHandler: [requireAuth, requirePermission('session:read')] },
    async (req) => {
      const user = req.user!
      const tz = await orgTimezone(user.orgId)
      const today = dateOnlyInTz(new Date(), tz)
      // Fetch a generous UTC window around the local day, then keep only the rows
      // whose LOCAL date is today (correct across the org's UTC offset).
      const rows = await prisma.session.findMany({
        where: {
          orgId: user.orgId,
          scheduledAt: { gte: new Date(today.getTime() - DAY_MS), lt: new Date(today.getTime() + 2 * DAY_MS) },
        },
        orderBy: { scheduledAt: 'asc' },
        select: { ...SELECT, resident: { select: { firstName: true, lastName: true, room: true } } },
      })
      const data = rows
        .filter((s) => dateOnlyInTz(s.scheduledAt, tz).getTime() === today.getTime())
        .map((s) => ({ ...toDTO(s), residentName: `${s.resident.firstName} ${s.resident.lastName}`, room: s.resident.room }))
      // `timezone` lets the client render TIMES in the facility zone (org-anchored).
      return { data, timezone: tz }
    },
  )

  // Schedule a session on a resident's agenda.
  app.post(
    '/residents/:residentId/sessions',
    { preHandler: [requireAuth, requirePermission('session:write')] },
    async (req, reply) => {
      const { residentId } = ResidentParam.parse(req.params)
      const body = CreateBody.parse(req.body)
      const user = req.user!
      await assertResidentInScope(req, residentId)

      const created = await prisma.session.create({
        data: {
          orgId: user.orgId,
          residentId,
          type: body.type,
          title: body.title,
          scheduledAt: body.scheduledAt,
          durationMin: body.durationMin,
          ownerRole: body.ownerRole,
          notes: body.notes,
          createdById: user.id,
        },
        select: SELECT,
      })
      await appendAuditFromReq(req, {
        action: AuditAction.CREATE,
        entityType: 'Session',
        entityId: created.id,
        metadata: { residentId, type: body.type, ownerRole: body.ownerRole },
      })
      return reply.status(201).send(toDTO(created))
    },
  )

  // Reschedule / complete / cancel a session (or edit its note).
  app.patch(
    '/sessions/:id',
    { preHandler: [requireAuth, requirePermission('session:write')] },
    async (req) => {
      const { id } = IdParam.parse(req.params)
      const body = PatchBody.parse(req.body)
      const user = req.user!
      const existing = await prisma.session.findFirst({ where: { id, orgId: user.orgId }, select: { id: true, residentId: true } })
      if (!existing) throw notFound('Session not found')

      const updated = await prisma.session.update({
        where: { id },
        data: {
          ...(body.status !== undefined ? { status: body.status } : {}),
          ...(body.scheduledAt !== undefined ? { scheduledAt: body.scheduledAt } : {}),
          ...(body.notes !== undefined ? { notes: body.notes } : {}),
        },
        select: SELECT,
      })
      await appendAuditFromReq(req, {
        action: AuditAction.UPDATE,
        entityType: 'Session',
        entityId: id,
        metadata: { residentId: existing.residentId, status: body.status ?? null },
      })
      return toDTO(updated)
    },
  )
}
