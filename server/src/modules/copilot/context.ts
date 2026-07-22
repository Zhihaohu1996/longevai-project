/**
 * Copilot context builder — the boundary that turns Prisma rows into the pure,
 * localized CopilotContext both providers consume. It reuses the SAME alert
 * renderer (messages.ts) and risk aggregation (overview) the rest of the app
 * uses, so the copilot can never describe a different reality than the panels.
 */
import { AlertStatus, AlertSeverity, RiskLevel, VitalType } from '@prisma/client'
import { prisma } from '../../lib/prisma.js'
import { notFound } from '../../lib/errors.js'
import { renderAlertText } from '../alerts/messages.js'
import type { CopilotAlert, CopilotContext, CopilotResidentDetail, Lang } from './types.js'

const ACTIVE = [AlertStatus.OPEN, AlertStatus.ACKNOWLEDGED]
const VITALS_SCAN = 60
const MEALS_RECENT = 18

function ageFrom(birthDate: Date): number {
  const now = new Date()
  let age = now.getUTCFullYear() - birthDate.getUTCFullYear()
  const m = now.getUTCMonth() - birthDate.getUTCMonth()
  if (m < 0 || (m === 0 && now.getUTCDate() < birthDate.getUTCDate())) age -= 1
  return age
}

/** Active alerts (org-wide, or one resident) rendered + localized to `lang`. */
async function loadActiveAlerts(
  orgId: string,
  lang: Lang,
  residentId?: string,
): Promise<CopilotAlert[]> {
  const rows = await prisma.alert.findMany({
    where: { orgId, status: { in: ACTIVE }, ...(residentId ? { residentId } : {}) },
    orderBy: [{ severity: 'desc' }, { createdAt: 'desc' }],
    select: {
      severity: true,
      area: true,
      ruleCode: true,
      evidence: true,
      residentId: true,
      resident: { select: { firstName: true, lastName: true, room: true } },
    },
  })
  return rows.map((a) => {
    const name = `${a.resident.firstName} ${a.resident.lastName}`
    const text = renderAlertText(a.ruleCode, (a.evidence ?? {}) as Record<string, unknown>, name)
    return {
      residentId: a.residentId,
      residentName: name,
      room: a.resident.room,
      severity: a.severity,
      area: a.area,
      title: text.title[lang],
      detail: text.detail[lang],
    }
  })
}

/** Deep view of one resident: latest vitals, active meds, meal adherence, alerts. */
async function buildResidentDetail(
  orgId: string,
  residentId: string,
  lang: Lang,
): Promise<CopilotResidentDetail> {
  const resident = await prisma.resident.findFirst({
    where: { id: residentId, orgId },
    select: { id: true, firstName: true, lastName: true, room: true, riskLevel: true, birthDate: true },
  })
  if (!resident) throw notFound('Resident not found')

  const [vitalRows, meds, meals, assessmentRows, alerts] = await Promise.all([
    prisma.vitalSign.findMany({
      where: { residentId, orgId },
      orderBy: { measuredAt: 'desc' },
      take: VITALS_SCAN,
      select: { type: true, value: true, unit: true, measuredAt: true },
    }),
    prisma.medication.findMany({
      where: { residentId, orgId, isActive: true },
      select: { name: true, doseMg: true, frequencyPerDay: true },
    }),
    prisma.mealAdherence.findMany({
      where: { residentId, orgId },
      orderBy: { date: 'desc' },
      take: MEALS_RECENT,
      select: { percent: true },
    }),
    prisma.assessment.findMany({
      where: { residentId, orgId },
      orderBy: { assessedAt: 'desc' },
      take: 40,
      select: { type: true, score: true, assessedAt: true },
    }),
    loadActiveAlerts(orgId, lang, residentId),
  ])

  // Latest reading per vital type (rows are newest-first).
  const latest = new Map<VitalType, (typeof vitalRows)[number]>()
  for (const v of vitalRows) if (!latest.has(v.type)) latest.set(v.type, v)

  // Latest assessment per scale (rows are newest-first).
  const latestAssessment = new Map<string, (typeof assessmentRows)[number]>()
  for (const a of assessmentRows) if (!latestAssessment.has(a.type)) latestAssessment.set(a.type, a)

  const mealAveragePct =
    meals.length > 0 ? Math.round(meals.reduce((a, m) => a + m.percent, 0) / meals.length) : null

  return {
    residentId: resident.id,
    displayName: `${resident.firstName} ${resident.lastName}`,
    room: resident.room,
    age: ageFrom(resident.birthDate),
    riskLevel: resident.riskLevel,
    vitals: [...latest.values()].map((v) => ({
      type: v.type,
      value: v.value.toNumber(),
      unit: v.unit,
      measuredAt: v.measuredAt.toISOString(),
    })),
    medications: meds.map((m) => ({
      name: m.name,
      doseMg: Number(m.doseMg),
      frequencyPerDay: m.frequencyPerDay,
    })),
    mealAveragePct,
    assessments: [...latestAssessment.values()].map((a) => ({
      type: a.type,
      score: a.score.toNumber(),
      assessedAt: a.assessedAt.toISOString(),
    })),
    alerts,
  }
}

export async function buildCopilotContext(
  orgId: string,
  lang: Lang,
  residentId?: string,
): Promise<CopilotContext> {
  const [riskGroups, items, resident] = await Promise.all([
    prisma.resident.groupBy({
      by: ['riskLevel'],
      where: { orgId, dischargedAt: null },
      _count: { _all: true },
    }),
    loadActiveAlerts(orgId, lang),
    residentId ? buildResidentDetail(orgId, residentId, lang) : Promise.resolve(null),
  ])

  const byRisk: Record<RiskLevel, number> = {
    [RiskLevel.GREEN]: 0,
    [RiskLevel.YELLOW]: 0,
    [RiskLevel.RED]: 0,
  }
  for (const g of riskGroups) byRisk[g.riskLevel] = g._count._all
  const total = byRisk.GREEN + byRisk.YELLOW + byRisk.RED

  const bySeverity: Record<AlertSeverity, number> = {
    [AlertSeverity.CRITICAL]: 0,
    [AlertSeverity.WARNING]: 0,
    [AlertSeverity.INFO]: 0,
  }
  for (const a of items) bySeverity[a.severity] += 1

  return {
    orgId,
    lang,
    residents: { total, byRisk },
    alerts: { active: items.length, bySeverity, items },
    resident,
  }
}
