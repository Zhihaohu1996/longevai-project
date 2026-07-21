import type { FastifyInstance } from 'fastify'
import { AlertStatus, AlertSeverity, RiskLevel } from '@prisma/client'
import { prisma } from '../../lib/prisma.js'
import { requireAuth, requirePermission } from '../rbac/guard.js'

/**
 * Facility overview — the aggregate payoff of the conflict-detection engine.
 * Turns the scattered alerts + residents into a single "who needs attention
 * now" picture: risk distribution, active alerts by severity, and the residents
 * with open alerts (worst-first). Org-scoped, read-only.
 */

const SEVERITY_RANK: Record<AlertSeverity, number> = {
  [AlertSeverity.CRITICAL]: 3,
  [AlertSeverity.WARNING]: 2,
  [AlertSeverity.INFO]: 1,
}

// "Active" = still needs eyes (open or acknowledged, not resolved/dismissed).
const ACTIVE_STATUSES = [AlertStatus.OPEN, AlertStatus.ACKNOWLEDGED]

export async function overviewRoutes(app: FastifyInstance): Promise<void> {
  app.get(
    '/overview',
    { preHandler: [requireAuth, requirePermission('alert:read')] },
    async (req) => {
      const orgId = req.user!.orgId

      const [riskGroups, activeAlerts] = await Promise.all([
        prisma.resident.groupBy({
          by: ['riskLevel'],
          where: { orgId, dischargedAt: null },
          _count: { _all: true },
        }),
        prisma.alert.findMany({
          where: { orgId, status: { in: ACTIVE_STATUSES } },
          select: {
            severity: true,
            residentId: true,
            resident: { select: { firstName: true, lastName: true, room: true, riskLevel: true } },
          },
        }),
      ])

      const byRisk: Record<RiskLevel, number> = {
        [RiskLevel.GREEN]: 0,
        [RiskLevel.YELLOW]: 0,
        [RiskLevel.RED]: 0,
      }
      for (const g of riskGroups) byRisk[g.riskLevel] = g._count._all
      const residentTotal = byRisk.GREEN + byRisk.YELLOW + byRisk.RED

      const bySeverity: Record<AlertSeverity, number> = {
        [AlertSeverity.CRITICAL]: 0,
        [AlertSeverity.WARNING]: 0,
        [AlertSeverity.INFO]: 0,
      }

      // Reduce active alerts to one row per resident: worst severity + count.
      const perResident = new Map<
        string,
        { residentId: string; name: string; room: string | null; riskLevel: RiskLevel; severity: AlertSeverity; alertCount: number }
      >()
      for (const a of activeAlerts) {
        bySeverity[a.severity] += 1
        const existing = perResident.get(a.residentId)
        if (!existing) {
          perResident.set(a.residentId, {
            residentId: a.residentId,
            name: `${a.resident.firstName} ${a.resident.lastName}`,
            room: a.resident.room,
            riskLevel: a.resident.riskLevel,
            severity: a.severity,
            alertCount: 1,
          })
        } else {
          existing.alertCount += 1
          if (SEVERITY_RANK[a.severity] > SEVERITY_RANK[existing.severity]) existing.severity = a.severity
        }
      }

      const attention = [...perResident.values()].sort(
        (x, y) => SEVERITY_RANK[y.severity] - SEVERITY_RANK[x.severity] || y.alertCount - x.alertCount,
      )

      return {
        residents: { total: residentTotal, byRisk },
        alerts: { active: activeAlerts.length, bySeverity },
        attention,
      }
    },
  )
}
