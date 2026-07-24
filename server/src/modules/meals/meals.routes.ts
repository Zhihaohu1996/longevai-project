import type { FastifyInstance } from 'fastify'
import { z } from 'zod'
import { AuditAction, MealType, Prisma } from '@prisma/client'
import { prisma } from '../../lib/prisma.js'
import { appendAuditFromReq } from '../../lib/audit.js'
import { notFound } from '../../lib/errors.js'
import { PageQuery, paginated } from '../../lib/pagination.js'
import { requireAuth, requirePermission, assertResidentInScope } from '../rbac/guard.js'
import { evaluateAndPersistAlerts } from '../alerts/service.js'
import { orgToday } from '../../lib/business-date.js'

/**
 * Meal adherence — how much of a served meal a resident actually ate. This is
 * the OTHER input to the flagship conflict rule (metformin + low intake), so a
 * write here auto-evaluates the rules exactly like a vital does. Recorded by
 * nursing (at the bedside) and nutrition.
 */

const ResidentParam = z.object({ residentId: z.string().min(1).max(40) })

const ListQuery = PageQuery.extend({
  mealType: z.nativeEnum(MealType).optional(),
})

const CLOCK_SKEW_MS = 5 * 60 * 1000

const CreateBody = z.object({
  mealType: z.nativeEnum(MealType),
  percent: z.number().int().min(0).max(100),
  // Defaults to the FACILITY's today (org timezone). A future date would sit
  // on tomorrow's unique (resident, date, meal) slot and later be silently
  // overwritten by the real record — reject it up front.
  date: z.coerce
    .date()
    .refine((d) => d.getTime() <= Date.now() + 24 * 60 * 60 * 1000 + CLOCK_SKEW_MS, 'date cannot be in the future')
    .refine((d) => d >= new Date('2000-01-01'), 'date is implausibly old')
    .optional(),
  note: z.string().max(255).optional(),
})

interface MealDTO {
  id: string
  date: string
  mealType: MealType
  percent: number
  note: string | null
  recordedById: string | null
}

function toDTO(m: {
  id: string
  date: Date
  mealType: MealType
  percent: number
  note: string | null
  recordedById: string | null
}): MealDTO {
  return { ...m, date: m.date.toISOString().slice(0, 10) }
}

const MEAL_SELECT = {
  id: true,
  date: true,
  mealType: true,
  percent: true,
  note: true,
  recordedById: true,
} as const

/** Normalize any timestamp to a UTC date-only value (matches @db.Date). */
function dateOnly(d: Date): Date {
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()))
}

export async function mealRoutes(app: FastifyInstance): Promise<void> {
  // LIST recent meal-adherence rows for a resident (newest first).
  app.get(
    '/residents/:residentId/meal-adherence',
    { preHandler: [requireAuth, requirePermission('meal:read')] },
    async (req) => {
      const { residentId } = ResidentParam.parse(req.params)
      const { skip, take, mealType } = ListQuery.parse(req.query)
      const user = req.user!
      await assertResidentInScope(req, residentId)

      const where: Prisma.MealAdherenceWhereInput = { residentId, orgId: user.orgId }
      if (mealType) where.mealType = mealType

      const [rows, total] = await Promise.all([
        prisma.mealAdherence.findMany({
          where,
          orderBy: [{ date: 'desc' }, { mealType: 'asc' }],
          skip,
          take,
          select: MEAL_SELECT,
        }),
        prisma.mealAdherence.count({ where }),
      ])
      return paginated(rows.map(toDTO), total, skip, take)
    },
  )

  // RECORD (or correct) a meal-adherence entry, then auto-evaluate the rules.
  app.post(
    '/residents/:residentId/meal-adherence',
    { preHandler: [requireAuth, requirePermission('meal:write')] },
    async (req, reply) => {
      const { residentId } = ResidentParam.parse(req.params)
      const body = CreateBody.parse(req.body)
      const user = req.user!
      await assertResidentInScope(req, residentId)


      // Facility-local business date — dinner logged at 19:00 in a UTC-6 home
      // must not land on tomorrow's slot (UTC is already past midnight).
      const date = body.date ? dateOnly(body.date) : await orgToday(user.orgId)

      // One row per (resident, date, mealType): re-recording corrects the entry.
      const existing = await prisma.mealAdherence.findUnique({
        where: { residentId_date_mealType: { residentId, date, mealType: body.mealType } },
        select: { id: true },
      })

      const row = await prisma.mealAdherence.upsert({
        where: { residentId_date_mealType: { residentId, date, mealType: body.mealType } },
        create: {
          orgId: user.orgId,
          residentId,
          date,
          mealType: body.mealType,
          percent: body.percent,
          recordedById: user.id,
          note: body.note ?? null,
        },
        update: {
          percent: body.percent,
          recordedById: user.id,
          note: body.note ?? null,
        },
        select: MEAL_SELECT,
      })

      await appendAuditFromReq(req, {
        action: existing ? AuditAction.UPDATE : AuditAction.CREATE,
        entityType: 'MealAdherence',
        entityId: row.id,
        // Codes only — never the intake value.
        metadata: { residentId, mealType: body.mealType },
      })

      // Low intake is half of the flagship conflict — re-check the rules now.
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
        req.log.error({ err, residentId }, 'auto alert evaluation failed after meal write')
      }

      return reply.status(existing ? 200 : 201).send(toDTO(row))
    },
  )
}
