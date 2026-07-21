/**
 * Conflict-detection rule engine — the deterministic core of the AI copilot.
 *
 * DESIGN STANCE (read before adding rules):
 *   A clinical safety alert must be DECIDED by code that is deterministic and
 *   unit-tested — never by an LLM. The LLM layer we add later only *explains*
 *   an alert in natural language; it does not decide whether one fires. So each
 *   rule here is a pure function of the resident's clinical snapshot, returns a
 *   structured AlertDraft (or null), and is covered by tests.
 *
 *   Alerts are ADVISORY. They prompt a human clinician to review a cross-
 *   discipline conflict — e.g. "the physician's dose and the nutrition team's
 *   intake data don't line up". They never assert a diagnosis or take a
 *   clinical action on their own.
 *
 * The flagship rule below is the product's headline: a high metformin dose
 * combined with sustained low meal intake is a coordination conflict worth a
 * human's eyes (hypoglycemia / metabolic risk).
 */
import {
  AlertArea,
  AlertSeverity,
  type AlertDraft,
  type ClinicalRule,
  type MealAdherenceSnapshot,
  type ResidentClinicalContext,
} from './clinical-context.js'
import { renderAlertText } from './messages.js'

// --- tunable thresholds (single source of truth; documented for auditors) ---

/** Metformin dose at/above which we treat the prescription as "meaningful"
 *  for this conflict. 850 mg is a common tablet strength and the product's
 *  headline threshold. */
export const METFORMIN_DOSE_MG_THRESHOLD = 850

/** Average recent meal adherence below which intake is "low". */
export const LOW_ADHERENCE_PCT = 70

/** Below this, intake is low enough to escalate the same conflict to CRITICAL. */
export const CRITICAL_ADHERENCE_PCT = 50

/** Don't fire on one skipped meal — require enough samples to trust the mean. */
export const MIN_ADHERENCE_SAMPLES = 3

// --- helpers (exported for testing) ---------------------------------------

/** Mean adherence percent over the provided window, or null if too few samples. */
export function averageMealAdherence(
  samples: readonly MealAdherenceSnapshot[],
): number | null {
  if (samples.length < MIN_ADHERENCE_SAMPLES) return null
  const sum = samples.reduce((acc, s) => acc + s.percent, 0)
  return sum / samples.length
}

/** Highest-dose active medication whose code matches, or null. */
function highestDose(
  ctx: ResidentClinicalContext,
  code: string,
): number | null {
  const doses = ctx.medications
    .filter((m) => m.code.toUpperCase() === code)
    .map((m) => m.doseMg)
  return doses.length ? Math.max(...doses) : null
}

// --- the flagship rule ------------------------------------------------------

export const hypoglycemiaRiskRule: ClinicalRule = {
  code: 'HYPOGLYCEMIA_RISK_METFORMIN_LOW_INTAKE',
  description:
    'High metformin dose combined with sustained low meal adherence — advisory review for hypoglycemia / metabolic risk.',
  evaluate(ctx): AlertDraft | null {
    const dose = highestDose(ctx, 'METFORMIN')
    if (dose === null || dose < METFORMIN_DOSE_MG_THRESHOLD) return null

    const avg = averageMealAdherence(ctx.mealAdherence)
    if (avg === null || avg >= LOW_ADHERENCE_PCT) return null

    const severity =
      avg < CRITICAL_ADHERENCE_PCT ? AlertSeverity.CRITICAL : AlertSeverity.WARNING
    const avgRounded = Math.round(avg)

    // Structured evidence is the source of truth; display text is rendered from
    // it (here and, later, at read time) so the two never diverge.
    const evidence = {
      medicationCode: 'METFORMIN',
      doseMg: dose,
      doseThresholdMg: METFORMIN_DOSE_MG_THRESHOLD,
      avgAdherencePct: avgRounded,
      adherenceThresholdPct: LOW_ADHERENCE_PCT,
      adherenceSamples: ctx.mealAdherence.length,
    }
    const { title, detail } = renderAlertText(this.code, evidence, ctx.displayName)

    return {
      ruleCode: this.code,
      severity,
      area: AlertArea.MEDICATION,
      residentId: ctx.residentId,
      title,
      detail,
      evidence,
    }
  },
}

// --- a vitals-driven rule (fires the moment a low reading is recorded) ------

/** Glucose at/below this (mg/dL) is hypoglycemia. */
export const GLUCOSE_HYPO_MG = 70
/** Below this is severe hypoglycemia — always CRITICAL. */
export const GLUCOSE_SEVERE_HYPO_MG = 54
/** Being on one of these makes a low reading more dangerous → escalate. */
export const GLUCOSE_LOWERING_MEDS = new Set([
  'METFORMIN',
  'INSULIN',
  'GLIBENCLAMIDE',
  'GLIMEPIRIDE',
  'GLIPIZIDE',
])

export const lowGlucoseReadingRule: ClinicalRule = {
  code: 'HYPOGLYCEMIA_LOW_GLUCOSE_READING',
  description:
    'A recent glucose reading in the hypoglycemic range, escalated when the resident is on a glucose-lowering medication.',
  evaluate(ctx): AlertDraft | null {
    const glucose = ctx.vitals.find((v) => v.type === 'GLUCOSE')
    if (!glucose || glucose.value >= GLUCOSE_HYPO_MG) return null

    const onLoweringMed = ctx.medications.some((m) =>
      GLUCOSE_LOWERING_MEDS.has(m.code.toUpperCase()),
    )
    const severe = glucose.value < GLUCOSE_SEVERE_HYPO_MG
    const severity =
      severe || onLoweringMed ? AlertSeverity.CRITICAL : AlertSeverity.WARNING

    const evidence = {
      glucoseMgDl: glucose.value,
      hypoThresholdMgDl: GLUCOSE_HYPO_MG,
      severeThresholdMgDl: GLUCOSE_SEVERE_HYPO_MG,
      onGlucoseLoweringMed: onLoweringMed,
    }
    const { title, detail } = renderAlertText(this.code, evidence, ctx.displayName)

    return {
      ruleCode: this.code,
      severity,
      area: AlertArea.CLINICAL,
      residentId: ctx.residentId,
      title,
      detail,
      evidence,
    }
  },
}

// --- more vitals-driven safety rules ----------------------------------------
// Conservative "flag for human review" triggers using widely-cited adult
// ranges. Thresholds are named constants so the facility's clinicians can tune
// them; every alert is advisory ("review suggested"), never a diagnosis.

function latestVital(ctx: ResidentClinicalContext, type: string): number | null {
  const v = ctx.vitals.find((x) => x.type === type)
  return v ? v.value : null
}

export const BP_SYS_HIGH = 160
export const BP_DIA_HIGH = 100
export const BP_SYS_CRISIS = 180
export const BP_DIA_CRISIS = 110

export const hypertensiveReadingRule: ClinicalRule = {
  code: 'HYPERTENSIVE_READING',
  description: 'A recent blood-pressure reading in the hypertensive range.',
  evaluate(ctx): AlertDraft | null {
    const systolic = latestVital(ctx, 'BP_SYSTOLIC')
    const diastolic = latestVital(ctx, 'BP_DIASTOLIC')
    if (systolic == null && diastolic == null) return null

    const crisis =
      (systolic != null && systolic >= BP_SYS_CRISIS) ||
      (diastolic != null && diastolic >= BP_DIA_CRISIS)
    const high =
      (systolic != null && systolic >= BP_SYS_HIGH) ||
      (diastolic != null && diastolic >= BP_DIA_HIGH)
    if (!high && !crisis) return null

    const severity = crisis ? AlertSeverity.CRITICAL : AlertSeverity.WARNING
    const evidence = {
      systolic,
      diastolic,
      highThreshold: `${BP_SYS_HIGH}/${BP_DIA_HIGH}`,
      crisisThreshold: `${BP_SYS_CRISIS}/${BP_DIA_CRISIS}`,
    }
    const { title, detail } = renderAlertText(this.code, evidence, ctx.displayName)
    return { ruleCode: this.code, severity, area: AlertArea.CLINICAL, residentId: ctx.residentId, title, detail, evidence }
  },
}

export const SPO2_LOW = 92
export const SPO2_CRITICAL = 88

export const lowSpo2Rule: ClinicalRule = {
  code: 'LOW_SPO2',
  description: 'A recent oxygen-saturation reading below the safe range.',
  evaluate(ctx): AlertDraft | null {
    const spo2 = latestVital(ctx, 'SPO2')
    if (spo2 == null || spo2 >= SPO2_LOW) return null
    const severity = spo2 < SPO2_CRITICAL ? AlertSeverity.CRITICAL : AlertSeverity.WARNING
    const evidence = { spo2Pct: spo2, lowThresholdPct: SPO2_LOW, criticalThresholdPct: SPO2_CRITICAL }
    const { title, detail } = renderAlertText(this.code, evidence, ctx.displayName)
    return { ruleCode: this.code, severity, area: AlertArea.CLINICAL, residentId: ctx.residentId, title, detail, evidence }
  },
}

export const TEMP_FEVER_C = 38.0
export const TEMP_HIGH_FEVER_C = 39.5

export const feverRule: ClinicalRule = {
  code: 'FEVER',
  description: 'A recent temperature reading in the febrile range.',
  evaluate(ctx): AlertDraft | null {
    const temp = latestVital(ctx, 'TEMPERATURE')
    if (temp == null || temp < TEMP_FEVER_C) return null
    const severity = temp >= TEMP_HIGH_FEVER_C ? AlertSeverity.CRITICAL : AlertSeverity.WARNING
    const evidence = { temperatureC: temp, feverThresholdC: TEMP_FEVER_C, highFeverThresholdC: TEMP_HIGH_FEVER_C }
    const { title, detail } = renderAlertText(this.code, evidence, ctx.displayName)
    return { ruleCode: this.code, severity, area: AlertArea.CLINICAL, residentId: ctx.residentId, title, detail, evidence }
  },
}

// --- registry + entry point -------------------------------------------------

/** All active rules. Adding a rule = add it here + a test. */
export const RULES: readonly ClinicalRule[] = [
  hypoglycemiaRiskRule,
  lowGlucoseReadingRule,
  hypertensiveReadingRule,
  lowSpo2Rule,
  feverRule,
]

/** Run every rule against a resident snapshot; return the alerts that fired. */
export function evaluateRules(ctx: ResidentClinicalContext): AlertDraft[] {
  const drafts: AlertDraft[] = []
  for (const rule of RULES) {
    const hit = rule.evaluate(ctx)
    if (hit) drafts.push(hit)
  }
  return drafts
}
