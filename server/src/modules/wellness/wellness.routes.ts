import type { FastifyInstance } from 'fastify'
import { z } from 'zod'
import { AlertStatus } from '@prisma/client'
import { prisma } from '../../lib/prisma.js'
import { notFound } from '../../lib/errors.js'
import { requireAuth, requirePermission, assertResidentInScope } from '../rbac/guard.js'

/**
 * Wellness summary — a FAMILY-SAFE view of a resident. Deliberately curated: it
 * exposes identity, a gentle overall status, recent vitals and meal adherence,
 * and only a COUNT of items the care team is attending — never the raw clinical
 * alert text (which needs a clinician's framing). Gated by resident:read +
 * resident-scope, so a family member only ever sees their linked resident.
 */

const ResidentParam = z.object({ residentId: z.string().min(1).max(40) })
const VITALS_SCAN = 40

function ageFrom(birthDate: Date): number {
  const now = new Date()
  let age = now.getUTCFullYear() - birthDate.getUTCFullYear()
  const m = now.getUTCMonth() - birthDate.getUTCMonth()
  if (m < 0 || (m === 0 && now.getUTCDate() < birthDate.getUTCDate())) age -= 1
  return age
}

export async function wellnessRoutes(app: FastifyInstance): Promise<void> {
  app.get(
    '/residents/:residentId/wellness',
    { preHandler: [requireAuth, requirePermission('resident:read')] },
    async (req) => {
      const { residentId } = ResidentParam.parse(req.params)
      const user = req.user!
      await assertResidentInScope(req, residentId)

      const resident = await prisma.resident.findFirst({
        where: { id: residentId, orgId: user.orgId },
        select: { firstName: true, lastName: true, room: true, birthDate: true, riskLevel: true },
      })
      if (!resident) throw notFound('Resident not found')

      const [vitalRows, meals, careItems] = await Promise.all([
        prisma.vitalSign.findMany({
          where: { residentId, orgId: user.orgId },
          orderBy: { measuredAt: 'desc' },
          take: VITALS_SCAN,
          select: { type: true, value: true, unit: true, measuredAt: true },
        }),
        prisma.mealAdherence.findMany({
          where: { residentId, orgId: user.orgId },
          orderBy: { date: 'desc' },
          take: 12,
          select: { percent: true },
        }),
        prisma.alert.count({
          where: { residentId, orgId: user.orgId, status: { in: [AlertStatus.OPEN, AlertStatus.ACKNOWLEDGED] } },
        }),
      ])

      const latest = new Map<string, (typeof vitalRows)[number]>()
      for (const v of vitalRows) if (!latest.has(v.type)) latest.set(v.type, v)
      const vitals = [...latest.values()].map((v) => ({
        type: v.type,
        value: v.value.toNumber(),
        unit: v.unit,
        measuredAt: v.measuredAt,
      }))

      const mealAveragePct =
        meals.length > 0 ? Math.round(meals.reduce((a, m) => a + m.percent, 0) / meals.length) : null

      return {
        resident: {
          firstName: resident.firstName,
          lastName: resident.lastName,
          room: resident.room,
          age: ageFrom(resident.birthDate),
        },
        status: resident.riskLevel, // frontend maps to a gentle label
        vitals,
        mealAveragePct,
        careItems, // "the team is attending N item(s)" — no clinical detail
        updatedAt: new Date(),
      }
    },
  )
}
