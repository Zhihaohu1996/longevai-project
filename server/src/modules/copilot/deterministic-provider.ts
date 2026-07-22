/**
 * Deterministic provider — the copilot's grounded fallback and the default until
 * an ANTHROPIC_API_KEY is configured.
 *
 * This is NOT the old scripted keyword bot: every sentence is composed from the
 * REAL CopilotContext (live residents, alerts, vitals, meds, meal adherence).
 * It classifies the question into an intent and renders the relevant slice of
 * live data as bilingual, advisory prose. When Claude is switched on it answers
 * the same questions with more nuance — but the data it stands on is identical.
 *
 * Everything here is ADVISORY ("review suggested"), never a diagnosis or order.
 */
import { AlertSeverity } from '@prisma/client'
import type { CopilotAlert, CopilotAnswer, CopilotContext, CopilotProvider, Lang } from './types.js'

const L = (lang: Lang, es: string, en: string): string => (lang === 'es' ? es : en)

const SEVERITY_RANK: Record<AlertSeverity, number> = {
  [AlertSeverity.CRITICAL]: 3,
  [AlertSeverity.WARNING]: 2,
  [AlertSeverity.INFO]: 1,
}

const SEVERITY_LABEL: Record<AlertSeverity, { es: string; en: string }> = {
  [AlertSeverity.CRITICAL]: { es: 'CRÍTICO', en: 'CRITICAL' },
  [AlertSeverity.WARNING]: { es: 'ADVERTENCIA', en: 'WARNING' },
  [AlertSeverity.INFO]: { es: 'INFORMATIVO', en: 'INFO' },
}

const VITAL_LABEL: Record<string, { es: string; en: string }> = {
  GLUCOSE: { es: 'Glucosa', en: 'Glucose' },
  BP_SYSTOLIC: { es: 'Presión sistólica', en: 'Systolic BP' },
  BP_DIASTOLIC: { es: 'Presión diastólica', en: 'Diastolic BP' },
  HEART_RATE: { es: 'Frecuencia cardíaca', en: 'Heart rate' },
  SPO2: { es: 'Saturación O₂', en: 'Oxygen sat.' },
  TEMPERATURE: { es: 'Temperatura', en: 'Temperature' },
  WEIGHT: { es: 'Peso', en: 'Weight' },
}

const vitalLabel = (type: string, lang: Lang): string =>
  VITAL_LABEL[type] ? L(lang, VITAL_LABEL[type]!.es, VITAL_LABEL[type]!.en) : type

const sev = (s: AlertSeverity, lang: Lang): string => `[${L(lang, SEVERITY_LABEL[s].es, SEVERITY_LABEL[s].en)}]`

/** Group per-alert rows into one line per resident: worst severity + all titles. */
function groupByResident(items: CopilotAlert[]) {
  const map = new Map<
    string,
    { name: string; room: string | null; severity: AlertSeverity; titles: string[] }
  >()
  for (const a of items) {
    const g = map.get(a.residentId) ?? { name: a.residentName, room: a.room, severity: a.severity, titles: [] }
    g.titles.push(a.title)
    if (SEVERITY_RANK[a.severity] > SEVERITY_RANK[g.severity]) g.severity = a.severity
    map.set(a.residentId, g)
  }
  return [...map.values()].sort((x, y) => SEVERITY_RANK[y.severity] - SEVERITY_RANK[x.severity])
}

function answerRisk(ctx: CopilotContext): string {
  const { lang } = ctx
  if (ctx.alerts.active === 0) {
    return L(
      lang,
      `**Sin residentes en riesgo activo.** El motor no detecta conflictos abiertos en los ${ctx.residents.total} residentes. Todos figuran estables por ahora.`,
      `**No residents at active risk.** The engine detects no open conflicts across the ${ctx.residents.total} residents. All are currently flagged stable.`,
    )
  }
  const groups = groupByResident(ctx.alerts.items)
  const header = L(
    lang,
    `**Residentes que requieren atención (${groups.length}):**`,
    `**Residents needing attention (${groups.length}):**`,
  )
  const lines = groups.map((g) => {
    const room = g.room ? L(lang, ` (Hab. ${g.room})`, ` (Rm. ${g.room})`) : ''
    return `\n${sev(g.severity, lang)} **${g.name}**${room} — ${g.titles.join('; ')}`
  })
  return `${header}\n${lines.join('')}`
}

function answerSummary(ctx: CopilotContext): string {
  const { lang, residents, alerts } = ctx
  const c = alerts.bySeverity[AlertSeverity.CRITICAL]
  const w = alerts.bySeverity[AlertSeverity.WARNING]
  return L(
    lang,
    `**Resumen — datos en vivo:**\n\n• Residentes activos: ${residents.total}\n• Distribución de riesgo: ${residents.byRisk.GREEN} estable · ${residents.byRisk.YELLOW} vigilancia · ${residents.byRisk.RED} alto\n• Alertas activas: ${alerts.active} (${c} críticas, ${w} de advertencia)\n\n${
      alerts.active > 0
        ? 'Escriba «riesgo» para ver quién requiere atención, o pregunte por un residente.'
        : 'Sin conflictos abiertos en este momento.'
    }`,
    `**Summary — live data:**\n\n• Active residents: ${residents.total}\n• Risk distribution: ${residents.byRisk.GREEN} stable · ${residents.byRisk.YELLOW} watch · ${residents.byRisk.RED} high\n• Active alerts: ${alerts.active} (${c} critical, ${w} warning)\n\n${
      alerts.active > 0
        ? 'Type "risk" to see who needs attention, or ask about a specific resident.'
        : 'No open conflicts right now.'
    }`,
  )
}

function answerPlan(ctx: CopilotContext): string {
  const { lang } = ctx
  const groups = groupByResident(ctx.alerts.items)
  const worst = groups[0]
  if (!worst) {
    return L(
      lang,
      'No hay conflictos abiertos para los que sugerir un plan. Todos los residentes figuran estables.',
      'There are no open conflicts to suggest a plan for. All residents are currently stable.',
    )
  }
  return L(
    lang,
    `**Secuencia de revisión sugerida — ${worst.name}:**\n\nMotivo: ${worst.titles.join('; ')}.\n\n> **Paso 1:** Revisión clínica del hallazgo por el rol responsable del área.\n> **Paso 2:** Contrastar con signos vitales y adherencia recientes del residente.\n> **Paso 3:** Revisión interdisciplinaria (Medicina + Nutrición/Enfermería según corresponda).\n> **Paso 4:** Registrar la acción y marcar la alerta como atendida.\n\n_Sugerencia advisory generada a partir de datos en vivo; requiere validación del clínico responsable._`,
    `**Suggested review sequence — ${worst.name}:**\n\nReason: ${worst.titles.join('; ')}.\n\n> **Step 1:** Clinical review of the finding by the role that owns the area.\n> **Step 2:** Cross-check against the resident's recent vitals and meal adherence.\n> **Step 3:** Interdisciplinary review (Medicine + Nutrition/Nursing as relevant).\n> **Step 4:** Record the action and mark the alert as handled.\n\n_Advisory suggestion generated from live data; requires the responsible clinician's validation._`,
  )
}

function answerResident(ctx: CopilotContext): string {
  const r = ctx.resident!
  const { lang } = ctx
  const room = r.room ? L(lang, ` · Hab. ${r.room}`, ` · Rm. ${r.room}`) : ''
  const ageStr = r.age != null ? L(lang, `${r.age} años`, `${r.age} yrs`) : '—'

  const vitals =
    r.vitals.length > 0
      ? r.vitals.map((v) => `${vitalLabel(v.type, lang)}: ${v.value} ${v.unit}`).join(' · ')
      : L(lang, 'sin registros recientes', 'no recent readings')

  const perDay = L(lang, '/día', '/day')
  const meds =
    r.medications.length > 0
      ? r.medications
          .map((m) => {
            // The seeded name often already carries the dose ("Metformina 850 mg");
            // only append it when it isn't already there, to avoid "850 mg 850 mg".
            const dose = m.name.includes(String(m.doseMg)) ? '' : ` ${m.doseMg} mg`
            return `${m.name}${dose} ×${m.frequencyPerDay}${perDay}`
          })
          .join(', ')
      : L(lang, 'ninguna activa', 'none active')

  const meal =
    r.mealAveragePct != null
      ? `${r.mealAveragePct}%`
      : L(lang, 'sin datos', 'no data')

  const alertBlock =
    r.alerts.length > 0
      ? r.alerts.map((a) => `\n${sev(a.severity, lang)} ${a.detail}`).join('')
      : L(lang, '\nSin alertas activas.', '\nNo active alerts.')

  return L(
    lang,
    `**${r.displayName}** — ${ageStr}${room} · riesgo ${r.riskLevel}\n\n• Signos vitales (últimos): ${vitals}\n• Medicación activa: ${meds}\n• Adherencia media a comidas: ${meal}\n\n**Alertas:**${alertBlock}`,
    `**${r.displayName}** — ${ageStr}${room} · risk ${r.riskLevel}\n\n• Latest vitals: ${vitals}\n• Active medication: ${meds}\n• Avg meal adherence: ${meal}\n\n**Alerts:**${alertBlock}`,
  )
}

function answerFallback(ctx: CopilotContext): string {
  const { lang } = ctx
  return L(
    lang,
    `He procesado su consulta sobre datos en vivo (${ctx.residents.total} residentes, ${ctx.alerts.active} alertas activas). Puedo ayudarle con:\n\n• **Riesgo** — quién requiere atención ahora\n• **Resumen** — panorama operativo del día\n• **Plan** — secuencia de revisión sugerida para el caso prioritario\n• **Un residente** — abra el copiloto desde su ficha para un análisis detallado\n\n¿Qué necesita?`,
    `I've processed your query against live data (${ctx.residents.total} residents, ${ctx.alerts.active} active alerts). I can help with:\n\n• **Risk** — who needs attention now\n• **Summary** — today's operational picture\n• **Plan** — a suggested review sequence for the priority case\n• **A resident** — open the copilot from their chart for a detailed read\n\nWhat do you need?`,
  )
}

const RE_RISK = /(riesgo|risk|prioridad|priorit|urgen|crític|critic|atenci|attention)/i
const RE_SUMMARY = /(resumen|summary|hoy|today|d[íi]a|overview|panorama|estado general|status)/i
const RE_PLAN = /(plan|intervenci|intervention|recomend|recommend|siguiente|next step|qu[ée] hago)/i

export class DeterministicProvider implements CopilotProvider {
  readonly name = 'deterministic' as const

  answer(question: string, ctx: CopilotContext): Promise<CopilotAnswer> {
    // A resident-scoped question always gets the resident-focused read.
    let text: string
    if (ctx.resident) text = answerResident(ctx)
    else if (RE_PLAN.test(question)) text = answerPlan(ctx)
    else if (RE_RISK.test(question)) text = answerRisk(ctx)
    else if (RE_SUMMARY.test(question)) text = answerSummary(ctx)
    else text = answerFallback(ctx)

    return Promise.resolve({ answer: text, provider: 'deterministic', model: null })
  }
}
