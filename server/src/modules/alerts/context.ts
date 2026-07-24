/**
 * Context builder — the boundary that turns Prisma rows into the pure
 * ResidentClinicalContext the rule engine (and, later, the LLM layer) consumes.
 * Keeping this here is what lets rules.ts stay database-free and trivially
 * testable.
 */
import { prisma } from '../../lib/prisma.js'
import { notFound } from '../../lib/errors.js'
import { latestVitalsPerType } from '../../lib/latest.js'
import type {
  MealAdherenceSnapshot,
  MedicationSnapshot,
  ResidentClinicalContext,
  VitalSnapshot,
} from './clinical-context.js'

/** How many recent meal-adherence rows feed the intake average (~6 days x 3). */
export const MEAL_ADHERENCE_WINDOW = 18

export async function buildResidentContext(
  orgId: string,
  residentId: string,
): Promise<ResidentClinicalContext> {
  const resident = await prisma.resident.findFirst({
    where: { id: residentId, orgId },
    select: { id: true, firstName: true, lastName: true },
  })
  if (!resident) throw notFound('Resident not found')

  const [meds, meals, latestVitals] = await Promise.all([
    prisma.medication.findMany({
      where: { residentId, orgId, isActive: true },
      select: { code: true, name: true, doseMg: true, frequencyPerDay: true },
    }),
    prisma.mealAdherence.findMany({
      where: { residentId, orgId },
      orderBy: { date: 'desc' },
      take: MEAL_ADHERENCE_WINDOW,
      select: { date: true, mealType: true, percent: true },
    }),
    // One findFirst per type — the SAME genuinely-latest-per-type the report
    // and copilot read. The old newest-40-rows scan silently evicted a type
    // once another was recorded frequently (hourly HR pushed yesterday's
    // glucose out of the window), so the safety engine and the clinical
    // report could describe different realities.
    latestVitalsPerType(orgId, residentId),
  ])

  const medications: MedicationSnapshot[] = meds.map((m) => ({
    code: m.code,
    name: m.name,
    doseMg: Number(m.doseMg),
    frequencyPerDay: m.frequencyPerDay,
  }))

  const mealAdherence: MealAdherenceSnapshot[] = meals.map((m) => ({
    date: m.date.toISOString().slice(0, 10),
    mealType: m.mealType,
    percent: m.percent,
  }))

  const vitals: VitalSnapshot[] = latestVitals.map((v) => ({
    type: v.type,
    value: v.value,
    unit: v.unit,
    measuredAt: v.measuredAt.toISOString(),
  }))

  return {
    residentId: resident.id,
    displayName: `${resident.firstName} ${resident.lastName}`,
    medications,
    mealAdherence,
    vitals,
  }
}
