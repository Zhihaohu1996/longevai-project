import type { FastifyInstance } from 'fastify'
import { z } from 'zod'
import { AuditAction, IncidentType, IncidentSeverity, IncidentStatus, Prisma } from '@prisma/client'
import { prisma } from '../../lib/prisma.js'
import { appendAudit } from '../../lib/audit.js'
import { notFound } from '../../lib/errors.js'
import { PageQuery, paginated } from '../../lib/pagination.js'
import { requireAuth, requirePermission, assertResidentInScope } from '../rbac/guard.js'

/**
 * Incidents — human-reported safety events (falls, med errors, behavioral
 * episodes…) with an escalation lifecycle (OPEN → REVIEWING → RESOLVED).
 * Distinct from Alerts (engine-detected): Nursing reports these; coordinators
 * and doctors review and resolve them.
 *
 * We store enum CODES + free text as-entered; bilingual labels are composed in
 * the app layer, so a record shows correctly in ES or EN with no migration.
 */

const ResidentParam = z.object({ residentId: z.string().min(1).max(40) })
const IncidentParam = z.object({ id: z.string().min(1).max(40) })

const CLOCK_SKEW_MS = 5 * 60 * 1000

const CreateBody = z.object({
  type: z.nativeEnum(IncidentType),
  severity: z.nativeEnum(IncidentSeverity),
  description: z.string().min(1).max(2000),
  location: z.string().max(120).optional(),
  // A safety event is reported after it happened: never in the future (a
  // phantom 2035 incident would pin the top of the queue forever) and never
  // outside the DB's plausible range (a 0500-01-01 typo must 400, not 500).
  occurredAt: z.coerce
    .date()
    .refine((d) => d.getTime() <= Date.now() + CLOCK_SKEW_MS, 'occurredAt cannot be in the future')
    .refine((d) => d >= new Date('2000-01-01'), 'occurredAt is implausibly old')
    .optional(),
})

const PatchBody = z
  .object({
    status: z.nativeEnum(IncidentStatus).optional(),
    resolution: z.string().max(2000).optional(),
  })
  .refine((b) => b.status !== undefined || b.resolution !== undefined, {
    message: 'Provide status and/or resolution',
  })

const ListQuery = PageQuery.extend({
  status: z.nativeEnum(IncidentStatus).optional(),
  severity: z.nativeEnum(IncidentSeverity).optional(),
  residentId: z.string().min(1).max(40).optional(),
})

const INCIDENT_SELECT = {
  id: true,
  residentId: true,
  type: true,
  severity: true,
  status: true,
  description: true,
  location: true,
  occurredAt: true,
  reportedById: true,
  resolvedById: true,
  resolvedAt: true,
  resolution: true,
  createdAt: true,
  resident: { select: { firstName: true, lastName: true, room: true } },
} as const

type IncidentRow = Prisma.IncidentGetPayload<{ select: typeof INCIDENT_SELECT }>

function toIncidentDTO(i: IncidentRow) {
  return {
    id: i.id,
    residentId: i.residentId,
    residentName: `${i.resident.firstName} ${i.resident.lastName}`,
    room: i.resident.room,
    type: i.type,
    severity: i.severity,
    status: i.status,
    description: i.description,
    location: i.location,
    occurredAt: i.occurredAt,
    reportedById: i.reportedById,
    resolvedById: i.resolvedById,
    resolvedAt: i.resolvedAt,
    resolution: i.resolution,
    createdAt: i.createdAt,
  }
}

export async function incidentRoutes(app: FastifyInstance): Promise<void> {
  // REPORT a new incident for a resident.
  app.post(
    '/residents/:residentId/incidents',
    { preHandler: [requireAuth, requirePermission('incident:write')] },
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

      const created = await prisma.incident.create({
        data: {
          orgId: user.orgId,
          residentId,
          type: body.type,
          severity: body.severity,
          description: body.description,
          location: body.location ?? null,
          occurredAt: body.occurredAt ?? new Date(),
          reportedById: user.id,
        },
        select: INCIDENT_SELECT,
      })

      await appendAudit({
        orgId: user.orgId,
        action: AuditAction.CREATE,
        entityType: 'Incident',
        entityId: created.id,
        actorUserId: user.id,
        actorRole: user.role,
        // Codes only — never the free-text description.
        metadata: { residentId, type: body.type, severity: body.severity },
        ip: req.ip,
        userAgent: req.headers['user-agent'],
      })

      return reply.status(201).send(toIncidentDTO(created))
    },
  )

  // LIST — org-wide, worst/newest first. Defaults to unresolved.
  app.get(
    '/incidents',
    { preHandler: [requireAuth, requirePermission('incident:read')] },
    async (req) => {
      const { skip, take, status, severity, residentId } = ListQuery.parse(req.query)
      const user = req.user!

      const where: Prisma.IncidentWhereInput = { orgId: user.orgId }
      if (status) where.status = status
      else where.status = { in: [IncidentStatus.OPEN, IncidentStatus.REVIEWING] }
      if (severity) where.severity = severity
      if (residentId) where.residentId = residentId

      const [rows, total] = await Promise.all([
        prisma.incident.findMany({
          where,
          orderBy: [{ occurredAt: 'desc' }],
          skip,
          take,
          select: INCIDENT_SELECT,
        }),
        prisma.incident.count({ where }),
      ])

      return paginated(rows.map(toIncidentDTO), total, skip, take)
    },
  )

  // REVIEW / RESOLVE an incident.
  app.patch(
    '/incidents/:id',
    { preHandler: [requireAuth, requirePermission('incident:write')] },
    async (req) => {
      const { id } = IncidentParam.parse(req.params)
      const body = PatchBody.parse(req.body)
      const user = req.user!

      const existing = await prisma.incident.findFirst({
        where: { id, orgId: user.orgId },
        select: { id: true },
      })
      if (!existing) throw notFound('Incident not found')

      const data: Prisma.IncidentUpdateInput = {}
      if (body.status) data.status = body.status
      if (body.resolution !== undefined) data.resolution = body.resolution
      if (body.status === IncidentStatus.RESOLVED) {
        data.resolvedById = user.id
        data.resolvedAt = new Date()
      } else if (body.status) {
        // Re-opened (or back to reviewing): stale resolution fields would
        // misrepresent an unresolved event as handled.
        data.resolvedById = null
        data.resolvedAt = null
        if (body.resolution === undefined) data.resolution = null
      }

      const updated = await prisma.incident.update({ where: { id }, data, select: INCIDENT_SELECT })

      await appendAudit({
        orgId: user.orgId,
        action: AuditAction.UPDATE,
        entityType: 'Incident',
        entityId: id,
        actorUserId: user.id,
        actorRole: user.role,
        metadata: { status: body.status ?? null },
        ip: req.ip,
        userAgent: req.headers['user-agent'],
      })

      return toIncidentDTO(updated)
    },
  )
}
