import { CareMilestoneType } from '@prisma/client'

/**
 * CareCycle derivation — the 16-week "Modelo Plenitud" cycle.
 *
 * currentWeek, progressPercent, the phase and each milestone's done/upcoming
 * status are all DERIVED here from startDate + the current date, never stored.
 * That means the cycle advances on its own as real time passes and can never
 * drift from a stale stored counter.
 */

export type Bilingual = { es: string; en: string }

// ---------------------------------------------------------------------------
// Phases — the four process phases of the "Modelo Plenitud" from the LongevAI
// System Architecture reference (Process Flow — Resident Lifecycle):
//   P1 Intake & Profiling (wk1) + P2 Planning & Activation (wk1-2)
//   P3 Weekly Monitoring Loop (wk2-15) — split here at the Week-8 mid-cycle
//      pivot, since the methodology re-orients the plan at Week 8
//   P4 Reporting, Evaluation & Closure (wk16)
// The Week-8 and Week-16 evaluations are MILESTONES within these phases, not
// phase boundaries of their own (see MILESTONE_CATALOG).
// ---------------------------------------------------------------------------
export type CyclePhase = {
  index: number
  key: string
  startWeek: number
  endWeek: number
  label: Bilingual
}

const PHASES: CyclePhase[] = [
  { index: 1, key: 'INTAKE', startWeek: 1, endWeek: 2, label: { es: 'Ingreso y perfilamiento', en: 'Intake & profiling' } },
  { index: 2, key: 'MONITORING', startWeek: 3, endWeek: 8, label: { es: 'Monitoreo semanal', en: 'Weekly monitoring' } },
  { index: 3, key: 'REORIENTATION', startWeek: 9, endWeek: 15, label: { es: 'Plan reorientado', en: 'Reoriented plan' } },
  { index: 4, key: 'CLOSURE', startWeek: 16, endWeek: 16, label: { es: 'Reporte y cierre', en: 'Reporting & closure' } },
]

// ---------------------------------------------------------------------------
// Milestone catalog — bilingual labels composed from the enum code (schema
// stores codes, not text). `category` drives the UI icon/color.
// ---------------------------------------------------------------------------
type MilestoneMeta = {
  week: number
  category: 'major' | 'clinical'
  title: Bilingual
  detail: Bilingual
}

export const MILESTONE_CATALOG: Record<CareMilestoneType, MilestoneMeta> = {
  [CareMilestoneType.INTAKE]: {
    week: 1,
    category: 'major',
    title: { es: 'Ingreso — Evaluación inicial', en: 'Admission — Baseline assessment' },
    detail: { es: 'Perfil clínico, emocional y funcional; Barthel + GDS de línea base.', en: 'Clinical, emotional and functional profile; baseline Barthel + GDS.' },
  },
  [CareMilestoneType.WEEK4_REVIEW]: {
    week: 4,
    category: 'clinical',
    title: { es: 'Primer reporte familiar (Semana 4)', en: 'First family report (Week 4)' },
    detail: { es: 'Reporte mensual empático a la familia; control de adherencia y ajuste del plan.', en: 'Empathic monthly family report; adherence check and plan adjustment.' },
  },
  [CareMilestoneType.MIDPOINT]: {
    week: 8,
    category: 'major',
    title: { es: 'Evaluación de punto medio (Semana 8)', en: 'Week 8 mid-cycle evaluation' },
    detail: { es: 'Comité interdisciplinario vs. línea base; escalas reaplicadas; reporte de 4 cuadrantes (Físico/Nutricional/Emocional/Clínico); el plan se reorienta.', en: 'Interdisciplinary committee vs. baseline; scales re-applied; 4-quadrant report (Physical/Nutritional/Emotional/Clinical); plan re-oriented.' },
  },
  [CareMilestoneType.WEEK12_REASSESS]: {
    week: 12,
    category: 'clinical',
    title: { es: 'Reporte familiar y revisión (Semana 12)', en: 'Family report & review (Week 12)' },
    detail: { es: 'Reporte mensual a la familia; revisión del plan y preparación del cierre.', en: 'Monthly family report; plan review and closeout preparation.' },
  },
  [CareMilestoneType.FINAL]: {
    week: 16,
    category: 'major',
    title: { es: 'Reporte final y cierre (Semana 16)', en: 'Week 16 final report & closure' },
    detail: { es: 'Evaluación integral final, reporte de 4 cuadrantes, ROI, encuesta de satisfacción y decisión de renovar o escalar.', en: 'Final integral evaluation, 4-quadrant report, ROI, satisfaction survey and renew-or-escalate decision.' },
  },
}

// The standard milestone set every cycle is seeded with, in week order.
export const DEFAULT_MILESTONES: CareMilestoneType[] = [
  CareMilestoneType.INTAKE,
  CareMilestoneType.WEEK4_REVIEW,
  CareMilestoneType.MIDPOINT,
  CareMilestoneType.WEEK12_REASSESS,
  CareMilestoneType.FINAL,
]

export const DAY_MS = 24 * 60 * 60 * 1000

/** UTC midnight of a date-only value, so week math ignores the time component. */
export function utcMidnight(d: Date): number {
  return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate())
}

/** Current cycle week (1..lengthWeeks), clamped. Week 1 is the start week. */
export function currentWeek(startDate: Date, lengthWeeks: number, now = new Date()): number {
  const elapsedDays = Math.floor((utcMidnight(now) - utcMidnight(startDate)) / DAY_MS)
  const wk = Math.floor(elapsedDays / 7) + 1
  return Math.min(Math.max(wk, 1), lengthWeeks)
}

export function phaseForWeek(week: number): CyclePhase {
  return PHASES.find((p) => week >= p.startWeek && week <= p.endWeek) ?? PHASES[PHASES.length - 1]!
}

export type MilestoneStatus = 'done' | 'current' | 'upcoming' | 'overdue'

/** Status of a milestone relative to the cycle's current week. Completion is
 *  EXPLICIT (completedAt) — a checkpoint the team never performed does NOT
 *  count as done just because the cycle moved past its week; it is 'overdue'. */
export function milestoneStatus(week: number, completedAt: Date | null, week0: number): MilestoneStatus {
  if (completedAt) return 'done'
  if (week < week0) return 'overdue'
  if (week === week0) return 'current'
  return 'upcoming'
}

export type MilestoneDTO = {
  id: string
  week: number
  type: CareMilestoneType
  category: 'major' | 'clinical'
  title: Bilingual
  detail: Bilingual
  status: MilestoneStatus
  completedAt: Date | null
}

export type CareCycleDTO = {
  id: string
  residentId: string
  cycleNumber: number
  status: string
  startDate: Date
  lengthWeeks: number
  currentWeek: number
  progressPercent: number
  weeksRemaining: number
  phase: { index: number; key: string; startWeek: number; endWeek: number; label: Bilingual }
  reports: { w8Ready: boolean; w16Ready: boolean }
  milestones: MilestoneDTO[]
}

type CycleRow = {
  id: string
  residentId: string
  cycleNumber: number
  status: string
  startDate: Date
  lengthWeeks: number
  milestones: { id: string; week: number; type: CareMilestoneType; completedAt: Date | null }[]
}

/** Assemble the derived DTO the dashboards consume from a stored cycle row. */
export function toCareCycleDTO(cycle: CycleRow, now = new Date()): CareCycleDTO {
  const week0 = currentWeek(cycle.startDate, cycle.lengthWeeks, now)
  const phase = phaseForWeek(week0)
  const milestones: MilestoneDTO[] = cycle.milestones
    .slice()
    .sort((a, b) => a.week - b.week)
    .map((m) => {
      const meta = MILESTONE_CATALOG[m.type]
      return {
        id: m.id,
        week: m.week,
        type: m.type,
        category: meta.category,
        title: meta.title,
        detail: meta.detail,
        status: milestoneStatus(m.week, m.completedAt, week0),
        completedAt: m.completedAt,
      }
    })
  return {
    id: cycle.id,
    residentId: cycle.residentId,
    cycleNumber: cycle.cycleNumber,
    status: cycle.status,
    startDate: cycle.startDate,
    lengthWeeks: cycle.lengthWeeks,
    currentWeek: week0,
    progressPercent: Math.round((week0 / cycle.lengthWeeks) * 100),
    weeksRemaining: Math.max(cycle.lengthWeeks - week0, 0),
    phase,
    reports: { w8Ready: week0 >= 8, w16Ready: week0 >= cycle.lengthWeeks },
    milestones,
  }
}
