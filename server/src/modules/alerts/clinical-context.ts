/**
 * Clinical context — the input the conflict-detection rules operate on.
 *
 * WHY A DEDICATED INPUT TYPE (and not "just pass Prisma rows"):
 *   The rule engine is the SAFETY-CRITICAL core of the product. It must be
 *   deterministic and unit-testable in isolation — no database, no network, no
 *   LLM. So rules operate on this plain "snapshot" of a resident, and the API
 *   layer is responsible for building it from Prisma rows at the boundary. That
 *   keeps the rules pure, the tests trivial, and the same snapshot is exactly
 *   what we will hand to the LLM explanation layer later (Week 2, once the
 *   Anthropic key arrives) as grounded context.
 *
 * i18n: rules emit CODES + structured evidence, never rendered display strings.
 * Bilingual text is composed from the code in rules.ts (mirrors the schema
 * convention "store codes, localize at the edge").
 */

export type Lang = 'es' | 'en'

export interface BilingualText {
  es: string
  en: string
}

// --- inputs ---------------------------------------------------------------

/** A medication the resident is actively prescribed. Maps to a future
 *  Medication / MedicationLog row; `code` is the canonical drug identifier. */
export interface MedicationSnapshot {
  code: string // canonical, uppercase, e.g. 'METFORMIN'
  name: string // as prescribed (free text, as entered)
  doseMg: number // milligrams per administration
  frequencyPerDay: number // administrations per day
}

export type MealType = 'BREAKFAST' | 'LUNCH' | 'DINNER' | 'SNACK'

/** How much of a served meal the resident actually ate, as a percentage. */
export interface MealAdherenceSnapshot {
  date: string // ISO date, 'YYYY-MM-DD'
  mealType: MealType
  percent: number // 0..100
}

/** Latest reading of one vital type (optional; some rules use vitals). */
export interface VitalSnapshot {
  type: string // VitalType code, e.g. 'GLUCOSE'
  value: number
  unit: string
  measuredAt: string // ISO timestamp
}

/** Everything a rule may inspect about one resident, at one moment. */
export interface ResidentClinicalContext {
  residentId: string
  displayName: string
  medications: MedicationSnapshot[]
  /** Recent adherence window (most-recent first is fine; order-independent). */
  mealAdherence: MealAdherenceSnapshot[]
  vitals: VitalSnapshot[]
}

// --- outputs --------------------------------------------------------------

// Union types now; these become Prisma enums in Increment A-2 with the same
// member names, so the mapping stays 1:1.
export const AlertSeverity = {
  INFO: 'INFO',
  WARNING: 'WARNING',
  CRITICAL: 'CRITICAL',
} as const
export type AlertSeverity = (typeof AlertSeverity)[keyof typeof AlertSeverity]

export const AlertArea = {
  CLINICAL: 'CLINICAL',
  MEDICATION: 'MEDICATION',
  NUTRITION: 'NUTRITION',
  PSYCH: 'PSYCH',
  PHYSIO: 'PHYSIO',
  OPERATIONS: 'OPERATIONS',
} as const
export type AlertArea = (typeof AlertArea)[keyof typeof AlertArea]

/**
 * A conflict the engine detected. This is what a rule returns and what the API
 * will persist as an Alert row. Note it carries NO free-form clinical verdict —
 * `title`/`detail` are advisory "review recommended" wording, and `evidence`
 * holds the numbers that made the rule fire (for audit + LLM grounding).
 */
export interface AlertDraft {
  ruleCode: string
  severity: AlertSeverity
  area: AlertArea
  residentId: string
  title: BilingualText
  detail: BilingualText
  /** The concrete values behind the decision. Never free clinical judgement. */
  evidence: Record<string, unknown>
}

/** A single rule: a pure, side-effect-free predicate over the context. */
export interface ClinicalRule {
  code: string
  description: string
  evaluate: (ctx: ResidentClinicalContext) => AlertDraft | null
}
