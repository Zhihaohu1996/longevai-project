import type { FastifyInstance } from 'fastify'
import { z } from 'zod'
import { AuditAction, Prisma } from '@prisma/client'
import { prisma } from '../../lib/prisma.js'
import { appendAudit } from '../../lib/audit.js'
import { notFound } from '../../lib/errors.js'
import { requireAuth, requirePermission, assertResidentInScope } from '../rbac/guard.js'
import { evaluateAndPersistAlerts } from '../alerts/service.js'

/**
 * Medications — the prescription list. `code` is the canonical UPPERCASE drug
 * identifier the conflict engine matches on (e.g. METFORMIN); `name` is free
 * text. Prescribing or changing a med AUTO-EVALUATES the rules, exactly like a
 * vital or meal write — so ordering metformin for a resident with low intake
 * raises the hypoglycemia-risk alert immediately, no manual step.
 *
 * Meds are never hard-deleted (they're clinical history): discontinue via
 * PATCH { isActive: false }, which stamps endedAt.
 */

const ResidentParam = z.object({ residentId: z.string().min(1).max(40) })
const MedParam = z.object({ id: z.string().min(1).max(40) })
const ListQuery = z.object({ includeInactive: z.enum(['true', 'false']).default('false') })

const CreateBody = z.object({
  code: z.string().min(1).max(64).transform((s) => s.trim().toUpperCase()),
  name: z.string().min(1).max(160),
  doseMg: z.number().positive().max(100_000),
  frequencyPerDay: z.number().int().min(1).max(24),
  route: z.string().max(40).optional(),
  startedAt: z.coerce.date().optional(),
  note: z.string().max(255).optional(),
})

const PatchBody = z
  .object({
    doseMg: z.number().positive().max(100_000).optional(),
    frequencyPerDay: z.number().int().min(1).max(24).optional(),
    route: z.string().max(40).optional(),
    note: z.string().max(255).optional(),
    isActive: z.boolean().optional(), // false = discontinue
  })
  .refine((b) => Object.values(b).some((v) => v !== undefined), { message: 'Provide at least one field' })

const SELECT = {
  id: true, residentId: true, code: true, name: true, doseMg: true,
  frequencyPerDay: true, route: true, isActive: true, startedAt: true,
  endedAt: true, note: true, prescribedById: true,
} as const

type Row = Prisma.MedicationGetPayload<{ select: typeof SELECT }>
const toDTO = (m: Row) => ({ ...m, doseMg: m.doseMg.toNumber() })

export async function medicationRoutes(app: FastifyInstance): Promise<void> {
  // LIST — active by default.
  app.get(
    '/residents/:residentId/medications',
    { preHandler: [requireAuth, requirePermission('medication:read')] },
    async (req) => {
      const { residentId } = ResidentParam.parse(req.params)
      const { includeInactive } = ListQuery.parse(req.query)
      const user = req.user!
      await assertResidentInScope(req, residentId)

      const rows = await prisma.medication.findMany({
        where: { residentId, orgId: user.orgId, ...(includeInactive === 'true' ? {} : { isActive: true }) },
        orderBy: [{ isActive: 'desc' }, { startedAt: 'desc' }],
        select: SELECT,
      })
      return { data: rows.map(toDTO) }
    },
  )

  // PRESCRIBE — create a medication + run the conflict engine.
  app.post(
    '/residents/:residentId/medications',
    { preHandler: [requireAuth, requirePermission('medication:write')] },
    async (req, reply) => {
      const { residentId } = ResidentParam.parse(req.params)
      const body = CreateBody.parse(req.body)
      const user = req.user!
      await assertResidentInScope(req, residentId)

      const resident = await prisma.resident.findFirst({ where: { id: residentId, orgId: user.orgId }, select: { id: true } })
      if (!resident) throw notFound('Resident not found')

      const created = await prisma.medication.create({
        data: {
          orgId: user.orgId,
          residentId,
          code: body.code,
          name: body.name,
          doseMg: new Prisma.Decimal(body.doseMg),
          frequencyPerDay: body.frequencyPerDay,
          route: body.route ?? null,
          startedAt: body.startedAt ?? new Date(),
          prescribedById: user.id,
          note: body.note ?? null,
          isActive: true,
        },
        select: SELECT,
      })

      await appendAudit({
        orgId: user.orgId,
        action: AuditAction.CREATE,
        entityType: 'Medication',
        entityId: created.id,
        actorUserId: user.id,
        actorRole: user.role,
        metadata: { residentId, code: body.code }, // code + dose are clinical; code alone is enough to trace
        ip: req.ip,
        userAgent: req.headers['user-agent'],
      })

      // A new prescription is a new input to the rules (e.g. metformin + low
      // intake). Best-effort: a rule failure must never fail the prescription.
      try {
        await evaluateAndPersistAlerts({ orgId: user.orgId, residentId, actorUserId: user.id, actorRole: user.role, ip: req.ip, userAgent: req.headers['user-agent'] })
      } catch (err) {
        req.log.error({ err, residentId }, 'auto-evaluate after prescribe failed')
      }

      return reply.status(201).send(toDTO(created))
    },
  )

  // ADJUST / DISCONTINUE — re-evaluates after the change.
  app.patch(
    '/medications/:id',
    { preHandler: [requireAuth, requirePermission('medication:write')] },
    async (req) => {
      const { id } = MedParam.parse(req.params)
      const body = PatchBody.parse(req.body)
      const user = req.user!

      const existing = await prisma.medication.findFirst({ where: { id, orgId: user.orgId }, select: { id: true, residentId: true } })
      if (!existing) throw notFound('Medication not found')

      const data: Prisma.MedicationUpdateInput = {}
      if (body.doseMg !== undefined) data.doseMg = new Prisma.Decimal(body.doseMg)
      if (body.frequencyPerDay !== undefined) data.frequencyPerDay = body.frequencyPerDay
      if (body.route !== undefined) data.route = body.route
      if (body.note !== undefined) data.note = body.note
      if (body.isActive !== undefined) {
        data.isActive = body.isActive
        data.endedAt = body.isActive ? null : new Date() // discontinue stamps the end date
      }

      const updated = await prisma.medication.update({ where: { id }, data, select: SELECT })

      await appendAudit({
        orgId: user.orgId,
        action: AuditAction.UPDATE,
        entityType: 'Medication',
        entityId: id,
        actorUserId: user.id,
        actorRole: user.role,
        metadata: { residentId: existing.residentId, ...(body.isActive !== undefined ? { isActive: body.isActive } : {}) },
        ip: req.ip,
        userAgent: req.headers['user-agent'],
      })

      try {
        await evaluateAndPersistAlerts({ orgId: user.orgId, residentId: existing.residentId, actorUserId: user.id, actorRole: user.role, ip: req.ip, userAgent: req.headers['user-agent'] })
      } catch (err) {
        req.log.error({ err, residentId: existing.residentId }, 'auto-evaluate after medication change failed')
      }

      return toDTO(updated)
    },
  )
}
