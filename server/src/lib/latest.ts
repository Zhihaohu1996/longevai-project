/**
 * True latest-reading-per-type queries.
 *
 * The old approach — fetch the N newest rows overall, reduce to first-seen per
 * type — silently EVICTS a type once another type is recorded frequently: a
 * resident on hourly HR+SpO2 monitoring pushes their last WEIGHT or GLUCOSE
 * out of any fixed window, and the copilot/report then claims those readings
 * don't exist. One indexed findFirst per enum member is exact regardless of
 * recording frequency, and trivially cheap at facility scale.
 */
import { VitalType, AssessmentType } from '@prisma/client'
import { prisma } from './prisma.js'

export interface LatestVital {
  type: VitalType
  value: number
  unit: string
  measuredAt: Date
}

export interface LatestAssessment {
  type: AssessmentType
  score: number
  assessedAt: Date
}

/** The genuinely-latest reading for every vital type that has one. */
export async function latestVitalsPerType(orgId: string, residentId: string): Promise<LatestVital[]> {
  const rows = await Promise.all(
    Object.values(VitalType).map((type) =>
      prisma.vitalSign.findFirst({
        where: { orgId, residentId, type },
        orderBy: { measuredAt: 'desc' },
        select: { type: true, value: true, unit: true, measuredAt: true },
      }),
    ),
  )
  return rows
    .filter((r): r is NonNullable<typeof r> => r !== null)
    .map((r) => ({ type: r.type, value: r.value.toNumber(), unit: r.unit, measuredAt: r.measuredAt }))
}

/** The genuinely-latest score for every assessment scale that has one. */
export async function latestAssessmentsPerType(orgId: string, residentId: string): Promise<LatestAssessment[]> {
  const rows = await Promise.all(
    Object.values(AssessmentType).map((type) =>
      prisma.assessment.findFirst({
        where: { orgId, residentId, type },
        orderBy: { assessedAt: 'desc' },
        select: { type: true, score: true, assessedAt: true },
      }),
    ),
  )
  return rows
    .filter((r): r is NonNullable<typeof r> => r !== null)
    .map((r) => ({ type: r.type, score: r.score.toNumber(), assessedAt: r.assessedAt }))
}
