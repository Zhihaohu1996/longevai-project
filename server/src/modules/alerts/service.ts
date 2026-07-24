/**
 * Alert service — the shared "evaluate a resident and persist any new alerts"
 * routine. Used both by the explicit evaluate endpoint AND automatically after a
 * vital is recorded, so the two paths can never drift. Idempotent: an OPEN alert
 * for the same (resident, rule) is never duplicated.
 */
import { AuditAction, AlertStatus, AlertArea, AlertSeverity, Prisma, type Role } from '@prisma/client'
import { prisma } from '../../lib/prisma.js'
import { appendAudit } from '../../lib/audit.js'
import { publishAlertsRaised } from '../../lib/events.js'
import { buildResidentContext } from './context.js'
import { evaluateRules } from './rules.js'
import { renderAlertText } from './messages.js'

export const ALERT_SELECT = {
  id: true,
  residentId: true,
  ruleCode: true,
  severity: true,
  area: true,
  status: true,
  evidence: true,
  createdAt: true,
  acknowledgedAt: true,
  resolvedAt: true,
  resident: { select: { firstName: true, lastName: true } },
} as const

export type AlertRow = Prisma.AlertGetPayload<{ select: typeof ALERT_SELECT }>

/** Persisted alert → API DTO, with bilingual text rendered from code + evidence. */
export function toAlertDTO(a: AlertRow) {
  const displayName = `${a.resident.firstName} ${a.resident.lastName}`
  const evidence = (a.evidence ?? {}) as Record<string, unknown>
  const { title, detail } = renderAlertText(a.ruleCode, evidence, displayName)
  return {
    id: a.id,
    residentId: a.residentId,
    residentName: displayName,
    ruleCode: a.ruleCode,
    severity: a.severity,
    area: a.area,
    status: a.status,
    title,
    detail,
    evidence,
    createdAt: a.createdAt,
    acknowledgedAt: a.acknowledgedAt,
    resolvedAt: a.resolvedAt,
  }
}

export interface EvaluateActor {
  orgId: string
  residentId: string
  actorUserId: string
  actorRole: Role
  ip?: string | undefined
  userAgent?: string | undefined
}

/** Severity rank for escalation checks (INFO < WARNING < CRITICAL). */
const SEVERITY_RANK: Record<AlertSeverity, number> = {
  [AlertSeverity.INFO]: 0,
  [AlertSeverity.WARNING]: 1,
  [AlertSeverity.CRITICAL]: 2,
}

/**
 * Run the rule engine for one resident and persist the alerts that are new.
 * An ACTIVE (OPEN or ACKNOWLEDGED) alert for the same rule is never duplicated;
 * instead its severity/evidence are refreshed when the engine's verdict
 * changed, and an ESCALATION (e.g. WARNING→CRITICAL after a prescription)
 * re-opens an acknowledged alert — worse news needs fresh eyes.
 */
export async function evaluateAndPersistAlerts(
  actor: EvaluateActor,
): Promise<{ created: AlertRow[]; duplicatesSkipped: number; updated: number }> {
  const { orgId, residentId, actorUserId, actorRole, ip, userAgent } = actor
  const ctx = await buildResidentContext(orgId, residentId)
  const drafts = evaluateRules(ctx)

  const created: AlertRow[] = []
  let duplicatesSkipped = 0
  let updated = 0

  for (const d of drafts) {
    const dup = await prisma.alert.findFirst({
      where: { orgId, residentId, ruleCode: d.ruleCode, status: { in: [AlertStatus.OPEN, AlertStatus.ACKNOWLEDGED] } },
      select: { id: true, severity: true, status: true, evidence: true },
    })
    if (dup) {
      const severityChanged = dup.severity !== (d.severity as AlertSeverity)
      const evidenceChanged = JSON.stringify(dup.evidence ?? {}) !== JSON.stringify(d.evidence ?? {})
      if (severityChanged || evidenceChanged) {
        const escalated = SEVERITY_RANK[d.severity as AlertSeverity] > SEVERITY_RANK[dup.severity]
        await prisma.alert.update({
          where: { id: dup.id },
          data: {
            severity: d.severity as AlertSeverity,
            evidence: d.evidence as Prisma.InputJsonValue,
            // An escalated acknowledged alert goes back to OPEN.
            ...(escalated && dup.status === AlertStatus.ACKNOWLEDGED ? { status: AlertStatus.OPEN } : {}),
          },
        })
        await appendAudit({
          orgId,
          action: AuditAction.UPDATE,
          entityType: 'Alert',
          entityId: dup.id,
          actorUserId,
          actorRole,
          // Codes only — never the resident's clinical values.
          metadata: { residentId, ruleCode: d.ruleCode, severity: d.severity, escalated },
          ip,
          userAgent,
        })
        updated += 1
        if (escalated) publishAlertsRaised(orgId, residentId, 1)
      } else {
        duplicatesSkipped += 1
      }
      continue
    }

    let row: AlertRow
    try {
      row = await prisma.alert.create({
        data: {
          orgId,
          residentId,
          ruleCode: d.ruleCode,
          severity: d.severity as AlertSeverity,
          area: d.area as AlertArea,
          status: AlertStatus.OPEN,
          evidence: d.evidence as Prisma.InputJsonValue,
          createdById: actorUserId,
          // Unique while OPEN — the DB is the arbiter under concurrency.
          openKey: `${orgId}:${residentId}:${d.ruleCode}`,
        },
        select: ALERT_SELECT,
      })
    } catch (err) {
      // A concurrent evaluation won the insert race — that is a duplicate,
      // not an error. Anything else propagates.
      if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
        duplicatesSkipped += 1
        continue
      }
      throw err
    }

    await appendAudit({
      orgId,
      action: AuditAction.CREATE,
      entityType: 'Alert',
      entityId: row.id,
      actorUserId,
      actorRole,
      // Codes only — never the resident's clinical values.
      metadata: { residentId, ruleCode: d.ruleCode, severity: d.severity },
      ip,
      userAgent,
    })

    created.push(row)
  }

  // Push a realtime nudge so a conflict raised by one role surfaces on the
  // others' panels without waiting for the 60s poll. Fire-and-forget; the
  // alert is already safely persisted regardless of who is listening.
  publishAlertsRaised(orgId, residentId, created.length)

  return { created, duplicatesSkipped, updated }
}
