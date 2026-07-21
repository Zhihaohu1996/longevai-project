/**
 * Alert display text — the SINGLE place a rule code + evidence becomes human,
 * bilingual wording. Both the rule engine (at detection time) and the alert-list
 * endpoint (at read time) render through here, so a persisted Alert only needs
 * to store `ruleCode` + `evidence` (never a frozen display string), exactly like
 * every other enum in the schema.
 *
 * The text is ADVISORY — "review suggested" — never a diagnosis or an order.
 */
import type { BilingualText } from './clinical-context.js'

export interface AlertText {
  title: BilingualText
  detail: BilingualText
}

export function renderAlertText(
  ruleCode: string,
  evidence: Record<string, unknown>,
  displayName: string,
): AlertText {
  switch (ruleCode) {
    case 'HYPOGLYCEMIA_RISK_METFORMIN_LOW_INTAKE': {
      const dose = Number(evidence.doseMg ?? 0)
      const avg = Number(evidence.avgAdherencePct ?? 0)
      const n = Number(evidence.adherenceSamples ?? 0)
      return {
        title: {
          es: 'Revisión sugerida: dosis alta de metformina con baja ingesta',
          en: 'Review suggested: high metformin dose with low food intake',
        },
        detail: {
          es: `${displayName} recibe metformina ${dose} mg con una adherencia media de comidas del ${avg}% (últimas ${n} tomas). La combinación puede aumentar el riesgo de hipoglucemia; se sugiere revisión conjunta de Medicina y Nutrición.`,
          en: `${displayName} is on metformin ${dose} mg with an average meal adherence of ${avg}% (last ${n} meals). This combination may increase hypoglycemia risk; a joint Medicine + Nutrition review is suggested.`,
        },
      }
    }
    case 'HYPOGLYCEMIA_LOW_GLUCOSE_READING': {
      const g = Number(evidence.glucoseMgDl ?? 0)
      const thr = Number(evidence.hypoThresholdMgDl ?? 70)
      const onMed = Boolean(evidence.onGlucoseLoweringMed)
      return {
        title: {
          es: 'Glucosa baja registrada (hipoglucemia)',
          en: 'Low glucose reading recorded (hypoglycemia)',
        },
        detail: {
          es: `${displayName} tiene una glucosa de ${g} mg/dL, por debajo del umbral de hipoglucemia (${thr} mg/dL)${onMed ? ' y está bajo medicación hipoglucemiante' : ''}. Se sugiere revisión clínica inmediata.`,
          en: `${displayName} has a glucose reading of ${g} mg/dL, below the hypoglycemia threshold (${thr} mg/dL)${onMed ? ' while on glucose-lowering medication' : ''}. Immediate clinical review is suggested.`,
        },
      }
    }
    case 'HYPERTENSIVE_READING': {
      const s = evidence.systolic ?? '—'
      const d = evidence.diastolic ?? '—'
      return {
        title: {
          es: 'Presión arterial elevada registrada',
          en: 'Elevated blood pressure recorded',
        },
        detail: {
          es: `${displayName} tiene una presión arterial de ${s}/${d} mmHg, dentro del rango hipertensivo. Se sugiere revisión clínica.`,
          en: `${displayName} has a blood pressure of ${s}/${d} mmHg, in the hypertensive range. Clinical review is suggested.`,
        },
      }
    }
    case 'LOW_SPO2': {
      const s = Number(evidence.spo2Pct ?? 0)
      const thr = Number(evidence.lowThresholdPct ?? 92)
      return {
        title: {
          es: 'Saturación de oxígeno baja',
          en: 'Low oxygen saturation',
        },
        detail: {
          es: `${displayName} tiene una SpO2 de ${s}%, por debajo del umbral seguro (${thr}%). Se sugiere revisión clínica inmediata.`,
          en: `${displayName} has an SpO2 of ${s}%, below the safe threshold (${thr}%). Immediate clinical review is suggested.`,
        },
      }
    }
    case 'FEVER': {
      const tC = Number(evidence.temperatureC ?? 0)
      const thr = Number(evidence.feverThresholdC ?? 38)
      return {
        title: {
          es: 'Fiebre registrada',
          en: 'Fever recorded',
        },
        detail: {
          es: `${displayName} tiene una temperatura de ${tC} °C, en el rango febril (≥ ${thr} °C). Se sugiere revisión clínica.`,
          en: `${displayName} has a temperature of ${tC} °C, in the febrile range (≥ ${thr} °C). Clinical review is suggested.`,
        },
      }
    }
    default:
      // Unknown rule code — never crash the list, degrade to a generic label.
      return {
        title: { es: 'Alerta de coordinación', en: 'Coordination alert' },
        detail: {
          es: `Se detectó una condición que requiere revisión (${ruleCode}).`,
          en: `A condition requiring review was detected (${ruleCode}).`,
        },
      }
  }
}
