import type { FastifyInstance } from 'fastify'
import { z } from 'zod'
import { AuditAction, AlertStatus, Prisma } from '@prisma/client'
import { prisma } from '../../lib/prisma.js'
import { appendAudit } from '../../lib/audit.js'
import { notFound } from '../../lib/errors.js'
import { requireAuth, requirePermission, assertResidentInScope } from '../rbac/guard.js'
import { ALERT_SELECT, toAlertDTO } from '../alerts/service.js'

/**
 * Resident report — a point-in-time clinical snapshot assembled from real data
 * (vitals, meal intake, medications, active alerts, risk). The frontend renders
 * it into a printable / downloadable document; this endpoint just returns the
 * structured payload (codes + values, localized at the edge).
 */

const ResidentParam = z.object({ residentId: z.string().min(1).max(40) })

const VITALS_SCAN = 60
const MEALS_RECENT = 12

function ageFrom(birthDate: Date): number {
  const now = new Date()
  let age = now.getUTCFullYear() - birthDate.getUTCFullYear()
  const m = now.getUTCMonth() - birthDate.getUTCMonth()
  if (m < 0 || (m === 0 && now.getUTCDate() < birthDate.getUTCDate())) age -= 1
  return age
}

export async function reportRoutes(app: FastifyInstance): Promise<void> {
  app.get(
    '/residents/:residentId/report',
    { preHandler: [requireAuth, requirePermission('resident:read')] },
    async (req) => {
      const { residentId } = ResidentParam.parse(req.params)
      const user = req.user!
      await assertResidentInScope(req, residentId)

      const resident = await prisma.resident.findFirst({
        where: { id: residentId, orgId: user.orgId },
        select: {
          id: true, firstName: true, lastName: true, room: true, riskLevel: true,
          birthDate: true, admittedAt: true, isSynthetic: true,
        },
      })
      if (!resident) throw notFound('Resident not found')

      const [vitalRows, meals, medications, alertRows] = await Promise.all([
        prisma.vitalSign.findMany({
          where: { residentId, orgId: user.orgId },
          orderBy: { measuredAt: 'desc' },
          take: VITALS_SCAN,
          select: { type: true, value: true, unit: true, measuredAt: true },
        }),
        prisma.mealAdherence.findMany({
          where: { residentId, orgId: user.orgId },
          orderBy: { date: 'desc' },
          take: MEALS_RECENT,
          select: { date: true, mealType: true, percent: true },
        }),
        prisma.medication.findMany({
          where: { residentId, orgId: user.orgId, isActive: true },
          select: { code: true, name: true, doseMg: true, frequencyPerDay: true, route: true },
        }),
        prisma.alert.findMany({
          where: { residentId, orgId: user.orgId, status: { in: [AlertStatus.OPEN, AlertStatus.ACKNOWLEDGED] } },
          orderBy: [{ severity: 'desc' }, { createdAt: 'desc' }],
          select: ALERT_SELECT,
        }),
      ])

      // Latest reading per vital type.
      const latest = new Map<string, (typeof vitalRows)[number]>()
      for (const v of vitalRows) if (!latest.has(v.type)) latest.set(v.type, v)
      const vitals = [...latest.values()].map((v) => ({
        type: v.type,
        value: v.value.toNumber(),
        unit: v.unit,
        measuredAt: v.measuredAt,
      }))

      const avgAdherence =
        meals.length > 0
          ? Math.round(meals.reduce((a, m) => a + m.percent, 0) / meals.length)
          : null

      await appendAudit({
        orgId: user.orgId,
        action: AuditAction.EXPORT,
        entityType: 'ResidentReport',
        entityId: resident.id,
        actorUserId: user.id,
        actorRole: user.role,
        metadata: { residentId },
        ip: req.ip,
        userAgent: req.headers['user-agent'],
      })

      return {
        generatedAt: new Date(),
        resident: {
          id: resident.id,
          firstName: resident.firstName,
          lastName: resident.lastName,
          room: resident.room,
          riskLevel: resident.riskLevel,
          age: ageFrom(resident.birthDate),
          admittedAt: resident.admittedAt,
          isSynthetic: resident.isSynthetic,
        },
        vitals,
        meals: {
          recent: meals.map((m) => ({
            date: m.date.toISOString().slice(0, 10),
            mealType: m.mealType,
            percent: m.percent,
          })),
          averagePct: avgAdherence,
        },
        medications: medications.map((m) => ({
          code: m.code,
          name: m.name,
          doseMg: new Prisma.Decimal(m.doseMg).toNumber(),
          frequencyPerDay: m.frequencyPerDay,
          route: m.route,
        })),
        alerts: alertRows.map(toAlertDTO),
      }
    },
  )
}
