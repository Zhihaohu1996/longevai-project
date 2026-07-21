/**
 * Context builder — the boundary that turns Prisma rows into the pure
 * ResidentClinicalContext the rule engine (and, later, the LLM layer) consumes.
 * Keeping this here is what lets rules.ts stay database-free and trivially
 * testable.
 */
import { prisma } from '../../lib/prisma.js'
import { notFound } from '../../lib/errors.js'
import type {
  MealAdherenceSnapshot,
  MedicationSnapshot,
  ResidentClinicalContext,
  VitalSnapshot,
} from './clinical-context.js'

/** How many recent meal-adherence rows feed the intake average (~6 days x 3). */
export const MEAL_ADHERENCE_WINDOW = 18

/** How many recent vital rows to scan when reducing to the latest per type. */
export const VITALS_SCAN_WINDOW = 40

export async function buildResidentContext(
  orgId: string,
  residentId: string,
): Promise<ResidentClinicalContext> {
  const resident = await prisma.resident.findFirst({
    where: { id: residentId, orgId },
    select: { id: true, firstName: true, lastName: true },
  })
  if (!resident) throw notFound('Resident not found')

  const [meds, meals, vitalRows] = await Promise.all([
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
    prisma.vitalSign.findMany({
      where: { residentId, orgId },
      orderBy: { measuredAt: 'desc' },
      take: VITALS_SCAN_WINDOW,
      select: { type: true, value: true, unit: true, measuredAt: true },
    }),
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

  // Reduce to the latest reading per vital type (rows come back newest-first).
  const latestByType = new Map<string, (typeof vitalRows)[number]>()
  for (const v of vitalRows) if (!latestByType.has(v.type)) latestByType.set(v.type, v)
  const vitals: VitalSnapshot[] = [...latestByType.values()].map((v) => ({
    type: v.type,
    value: Number(v.value),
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
